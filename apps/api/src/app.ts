import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import sensible from "@fastify/sensible";
import {
  CATEGORY_LABELS,
  COMPONENT_CATALOG,
  createDiagramBodySchema,
  createVersionBodySchema,
  updateDiagramBodySchema
} from "./shared/index.js";
import { z } from "zod";
import { requireAuth } from "./auth.js";
import { supabaseAdmin } from "./db.js";
import { env } from "./env.js";
import type { AuthenticatedRequest } from "./types.js";

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  cursor: z.string().datetime().optional()
});

const idParamSchema = z.object({
  id: z.string().uuid()
});

const versionParamSchema = z.object({
  id: z.string().uuid(),
  versionNumber: z.coerce.number().int().positive()
});

export function buildServer() {
  const app = Fastify({
    logger: true,
    bodyLimit: 1_500_000
  });

  app.register(cors, {
    origin: env.corsOrigin
  });

  app.register(rateLimit, {
    max: 60,
    timeWindow: "1 minute"
  });

  app.register(sensible);

  app.get("/api/v1/health", async () => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  app.get("/api/v1/components", async () => {
    const grouped = Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
      key,
      label,
      items: COMPONENT_CATALOG.filter((item) => item.category === key)
    }));
    return { categories: grouped };
  });

  app.register(async (privateRoutes) => {
    privateRoutes.addHook("preHandler", requireAuth);

    privateRoutes.get("/api/v1/diagrams", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const query = listQuerySchema.parse(request.query);

      let dbQuery = supabaseAdmin
        .from("diagrams")
        .select("id,title,description,updated_at,created_at", { count: "exact" })
        .eq("owner_id", authRequest.auth.userId)
        .order("updated_at", { ascending: false })
        .limit(query.limit + 1);

      if (query.cursor) {
        dbQuery = dbQuery.lt("updated_at", query.cursor);
      }

      const { data, error } = await dbQuery;
      if (error) {
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to list diagrams");
      }

      const rows = data ?? [];
      const hasMore = rows.length > query.limit;
      const items = hasMore ? rows.slice(0, query.limit) : rows;
      const nextCursor = hasMore ? items[items.length - 1]?.updated_at ?? null : null;

      return {
        items,
        nextCursor
      };
    });

    privateRoutes.post("/api/v1/diagrams", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const body = createDiagramBodySchema.parse(request.body);

      const { data, error } = await supabaseAdmin
        .from("diagrams")
        .insert({
          owner_id: authRequest.auth.userId,
          title: body.title,
          description: body.description ?? null,
          current_state: body.state
        })
        .select("id,title,description,created_at,updated_at")
        .single();

      if (error) {
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to create diagram");
      }

      return data;
    });

    privateRoutes.get("/api/v1/diagrams/:id", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const params = idParamSchema.parse(request.params);

      const { data, error } = await supabaseAdmin
        .from("diagrams")
        .select("id,title,description,current_state,created_at,updated_at")
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          throw request.server.httpErrors.notFound("Diagram not found");
        }
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to load diagram");
      }

      return data;
    });

    privateRoutes.put("/api/v1/diagrams/:id", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const params = idParamSchema.parse(request.params);
      const body = updateDiagramBodySchema.parse(request.body);

      const payload: Record<string, unknown> = {
        updated_at: new Date().toISOString()
      };

      if (body.title !== undefined) payload.title = body.title;
      if (body.description !== undefined) payload.description = body.description;
      if (body.state !== undefined) payload.current_state = body.state;

      const { data, error } = await supabaseAdmin
        .from("diagrams")
        .update(payload)
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId)
        .select("id,title,description,current_state,updated_at")
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          throw request.server.httpErrors.notFound("Diagram not found");
        }
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to update diagram");
      }

      return data;
    });

    privateRoutes.delete("/api/v1/diagrams/:id", async (request, reply) => {
      const authRequest = request as AuthenticatedRequest;
      const params = idParamSchema.parse(request.params);

      const { error } = await supabaseAdmin
        .from("diagrams")
        .delete()
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId);

      if (error) {
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to delete diagram");
      }

      reply.code(204);
      return null;
    });

    privateRoutes.post("/api/v1/diagrams/:id/versions", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const params = idParamSchema.parse(request.params);
      const body = createVersionBodySchema.parse(request.body ?? {});

      const { data: diagram, error: diagramError } = await supabaseAdmin
        .from("diagrams")
        .select("id,current_state")
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId)
        .single();

      if (diagramError || !diagram) {
        throw request.server.httpErrors.notFound("Diagram not found");
      }

      const { data: latestVersionRows, error: versionReadError } = await supabaseAdmin
        .from("diagram_versions")
        .select("version_number")
        .eq("diagram_id", params.id)
        .order("version_number", { ascending: false })
        .limit(1);

      if (versionReadError) {
        request.log.error(versionReadError);
        throw request.server.httpErrors.internalServerError("Failed to read versions");
      }

      const currentVersion = latestVersionRows?.[0]?.version_number ?? 0;
      const nextVersion = currentVersion + 1;

      const { data, error } = await supabaseAdmin
        .from("diagram_versions")
        .insert({
          diagram_id: params.id,
          version_number: nextVersion,
          state: body.state ?? diagram.current_state
        })
        .select("id,diagram_id,version_number,created_at")
        .single();

      if (error) {
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to create version");
      }

      return data;
    });

    privateRoutes.get("/api/v1/diagrams/:id/versions", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const params = idParamSchema.parse(request.params);

      const { data: diagram, error: diagramError } = await supabaseAdmin
        .from("diagrams")
        .select("id")
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId)
        .single();

      if (diagramError || !diagram) {
        throw request.server.httpErrors.notFound("Diagram not found");
      }

      const { data, error } = await supabaseAdmin
        .from("diagram_versions")
        .select("id,version_number,created_at")
        .eq("diagram_id", params.id)
        .order("version_number", { ascending: false });

      if (error) {
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to list versions");
      }

      return { items: data ?? [] };
    });

    privateRoutes.get("/api/v1/diagrams/:id/versions/:versionNumber", async (request) => {
      const authRequest = request as AuthenticatedRequest;
      const params = versionParamSchema.parse(request.params);

      const { data: diagram, error: diagramError } = await supabaseAdmin
        .from("diagrams")
        .select("id")
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId)
        .single();

      if (diagramError || !diagram) {
        throw request.server.httpErrors.notFound("Diagram not found");
      }

      const { data, error } = await supabaseAdmin
        .from("diagram_versions")
        .select("id,diagram_id,version_number,state,created_at")
        .eq("diagram_id", params.id)
        .eq("version_number", params.versionNumber)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          throw request.server.httpErrors.notFound("Version not found");
        }
        request.log.error(error);
        throw request.server.httpErrors.internalServerError("Failed to fetch version");
      }

      return data;
    });

    privateRoutes.get("/api/v1/diagrams/:id/export/json", async (request, reply) => {
      const authRequest = request as AuthenticatedRequest;
      const params = idParamSchema.parse(request.params);

      const { data, error } = await supabaseAdmin
        .from("diagrams")
        .select("id,title,current_state,updated_at")
        .eq("id", params.id)
        .eq("owner_id", authRequest.auth.userId)
        .single();

      if (error || !data) {
        throw request.server.httpErrors.notFound("Diagram not found");
      }

      const safeTitle = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const filename = `${safeTitle || "diagram"}-${data.id}.json`;

      reply.header("Content-Type", "application/json");
      reply.header("Content-Disposition", `attachment; filename="${filename}"`);
      return {
        id: data.id,
        title: data.title,
        updatedAt: data.updated_at,
        state: data.current_state
      };
    });
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof z.ZodError) {
      reply.status(400).send({
        error: "Validation failed",
        details: error.issues
      });
      return;
    }

    request.log.error(error);
    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof error.statusCode === "number"
        ? error.statusCode
        : 500;
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected server error";

    reply.status(statusCode).send({
      error: message
    });
  });

  return app;
}
