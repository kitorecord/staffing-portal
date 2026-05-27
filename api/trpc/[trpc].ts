/**
 * Vercel Serverless Function — tRPC handler
 * Maneja todas las rutas /api/trpc/* como una función serverless.
 */
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import express from "express";
import { appRouter } from "../../server/routers";
import { createContext } from "../../server/_core/context";

// Crear la app Express una sola vez (reutilizable entre invocaciones warm)
const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use(
  "/api/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

export default function handler(req: VercelRequest, res: VercelResponse) {
  // Adaptar VercelRequest/VercelResponse a Express
  return app(req as any, res as any);
}
