import type { FastifyReply, FastifyRequest } from "fastify";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "./env.js";

const jwks = createRemoteJWKSet(new URL(env.supabaseJwksUrl));

function getBearerToken(request: FastifyRequest): string | null {
  const value = request.headers.authorization;
  if (!value) return null;
  const [scheme, token] = value.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const token = getBearerToken(request);
  if (!token) {
    reply.code(401).send({ error: "Missing bearer token" });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `${env.supabaseUrl}/auth/v1`
    });
    const userId = payload.sub;
    if (!userId) {
      reply.code(401).send({ error: "Invalid token payload" });
      return;
    }

    request.auth = {
      userId,
      email: typeof payload.email === "string" ? payload.email : undefined
    };
  } catch {
    reply.code(401).send({ error: "Invalid or expired token" });
  }
}
