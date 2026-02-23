import type { FastifyRequest } from "fastify";

export interface AuthContext {
  userId: string;
  email?: string;
}

export interface AuthenticatedRequest extends FastifyRequest {
  auth: AuthContext;
}

declare module "fastify" {
  interface FastifyRequest {
    auth?: AuthContext;
  }
}
