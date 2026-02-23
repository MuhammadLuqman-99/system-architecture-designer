import { z } from "zod";

export const componentCategorySchema = z.enum([
  "compute",
  "storage",
  "network",
  "security",
  "api",
  "messaging",
  "devops"
]);

export const diagramNodeSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  category: componentCategorySchema,
  label: z.string().min(1).max(120),
  position: z.object({
    x: z.number(),
    y: z.number()
  }),
  size: z.object({
    w: z.number().positive(),
    h: z.number().positive()
  }),
  data: z.record(z.unknown()).default({})
});

export const diagramEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  markerEnd: z.literal("arrow").default("arrow"),
  label: z.string().max(80).default(""),
  animated: z.boolean().default(true),
  style: z
    .object({
      strokeWidth: z.number().min(1).max(6),
      stroke: z.string().min(3).max(40)
    })
    .default({
      strokeWidth: 2,
      stroke: "#91A3B0"
    })
});

export const diagramViewportSchema = z.object({
  x: z.number(),
  y: z.number(),
  zoom: z.number().min(0.2).max(3)
});

export const diagramGridSchema = z.object({
  enabled: z.boolean(),
  size: z.number().int().min(8).max(64)
});

export const diagramMetaSchema = z.object({
  schemaVersion: z.literal(1)
});

export const diagramStateSchema = z.object({
  nodes: z.array(diagramNodeSchema).max(500),
  edges: z.array(diagramEdgeSchema).max(1000),
  viewport: diagramViewportSchema,
  grid: diagramGridSchema,
  meta: diagramMetaSchema
});

export const createDiagramBodySchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  state: diagramStateSchema
});

export const updateDiagramBodySchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  state: diagramStateSchema.optional()
});

export const createVersionBodySchema = z.object({
  state: diagramStateSchema.optional()
});

export type SchemaComponentCategory = z.infer<typeof componentCategorySchema>;
export type DiagramNodePayload = z.infer<typeof diagramNodeSchema>;
export type DiagramEdgePayload = z.infer<typeof diagramEdgeSchema>;
export type DiagramState = z.infer<typeof diagramStateSchema>;
export type CreateDiagramBody = z.infer<typeof createDiagramBodySchema>;
export type UpdateDiagramBody = z.infer<typeof updateDiagramBodySchema>;
export type CreateVersionBody = z.infer<typeof createVersionBodySchema>;
