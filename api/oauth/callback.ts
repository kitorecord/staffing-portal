/**
 * Vercel Serverless Function — OAuth callback
 * Maneja el callback de Manus OAuth en /api/oauth/callback
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import express from "express";
import { registerOAuthRoutes } from "../../server/_core/oauth";

const app = express();
app.use(express.json());
registerOAuthRoutes(app);

export default function handler(req: VercelRequest, res: VercelResponse) {
  return app(req as any, res as any);
}
