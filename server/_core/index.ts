import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { enviarNotificacionSolicitud, type DatosSolicitud } from "../emailService";
import {
  getSolicitudCompleta,
  crearRegistroCrm,
  actualizarFlagEmailSolicitud,
  getSolicitudesSinEmail,
  getItemsSolicitud,
  marcarEmailEnviado,
} from "../db";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // ─────────────────────────────────────────────────────────────────────────
  // POST /api/actions/notificar-solicitud
  // Acción de backend: envía email SMTP + crea registro CRM pendiente
  // Se invoca de forma asíncrona tras crear una solicitud exitosa.
  // ─────────────────────────────────────────────────────────────────────────
  app.post("/api/actions/notificar-solicitud", async (req, res) => {
    const { solicitudId, dominio } = req.body as { solicitudId?: unknown; dominio?: string };

    // Validar input
    const id = Number(solicitudId);
    if (!id || isNaN(id)) {
      return res.status(400).json({
        success: false,
        error: "solicitudId inválido o ausente",
      });
    }

    // Responder inmediatamente al cliente (no bloquear)
    res.json({ success: true, message: "Acción de notificación iniciada" });

    // Ejecutar la acción de forma asíncrona
    setImmediate(async () => {
      try {
        // 1. Cargar datos completos de la solicitud desde BD
        const data = await getSolicitudCompleta(id);
        if (!data) {
          console.error(`[notificar-solicitud] Solicitud #${id} no encontrada en BD`);
          return;
        }

        const { solicitud, items } = data;

        // 2. Calcular monto estimado total
        const montoEstimadoUf = items.reduce((sum, item) => {
          return sum + (item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) * item.duracionMeses : 0);
        }, 0);

        // 3. Construir objeto datosSolicitud
        const datosSolicitud: DatosSolicitud = {
          solicitudId: id,
          fechaCreacion: solicitud.createdAt,
          nombreContacto: solicitud.nombreContacto,
          emailContacto: solicitud.emailContacto,
          empresa: solicitud.empresa,
          descripcionProyecto: solicitud.descripcionProyecto,
          montoEstimadoUf,
          dominio: dominio || process.env.VITE_APP_DOMAIN || "https://portal.st-computacion.com",
          items: items.map((item) => ({
            nombrePerfil: item.nombrePerfil || `Perfil #${item.idPerfilOferta}`,
            rol: item.tipoRol || "—",
            seniority: item.seniority || "—",
            modalidad: item.modalidad || "—",
            duracionMeses: item.duracionMeses,
            tarifaUf: item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) : null,
            descuentoPct: item.descuentoPct ? parseFloat(item.descuentoPct) : null,
          })),
        };

        // 4. Enviar notificación por email SMTP
        const emailResult = await enviarNotificacionSolicitud(datosSolicitud);

        // 5. Actualizar flag en BD según resultado del envío
        await actualizarFlagEmailSolicitud(id, emailResult.success);

        // 6. Crear registro CRM pendiente (independiente del resultado del email)
        await crearRegistroCrm({
          solicitudId: id,
          nombreContacto: solicitud.nombreContacto,
          emailContacto: solicitud.emailContacto,
          empresa: solicitud.empresa,
          descripcionProyecto: solicitud.descripcionProyecto,
          fechaCreacion: solicitud.createdAt,
          montoEstimadoUf,
          items: datosSolicitud.items,
        });

        console.log(
          `[notificar-solicitud] Acción completada para solicitud #${id}: email=${emailResult.success ? "OK" : "FAIL"}, CRM=pendiente`
        );
      } catch (err) {
        console.error(`[notificar-solicitud] Error inesperado para solicitud #${id}:`, err);
      }
    });
  });
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // JOB DE RETRY: Reintenta enviar emails de notificación fallidos
  // Se ejecuta cada 5 minutos. Solo actúa si hay solicitudes sin email enviado.
  // ─────────────────────────────────────────────────────────────────────────
  const RETRY_INTERVAL_MS = 5 * 60 * 1000; // 5 minutos
  const MAX_RETRIES_PER_CYCLE = 5;

  const retryEmailJob = async () => {
    try {
      const pendientes = await getSolicitudesSinEmail();
      if (pendientes.length === 0) return;

      console.log(`[retry-email-job] ${pendientes.length} solicitud(es) sin email. Procesando hasta ${MAX_RETRIES_PER_CYCLE}...`);

      const lote = pendientes.slice(0, MAX_RETRIES_PER_CYCLE);

      for (const solicitud of lote) {
        try {
          // Obtener items de la solicitud
          const items = await getItemsSolicitud(solicitud.id);

          // Calcular monto estimado
          const montoEstimadoUf = items.reduce((sum, item) => {
            return sum + (item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) * item.duracionMeses : 0);
          }, 0);

          // Construir datos para el email
          const datosSolicitud: DatosSolicitud = {
            solicitudId: solicitud.id,
            fechaCreacion: solicitud.createdAt,
            nombreContacto: solicitud.nombreContacto,
            emailContacto: solicitud.emailContacto,
            empresa: solicitud.empresa,
            descripcionProyecto: solicitud.descripcionProyecto,
            montoEstimadoUf,
            dominio: process.env.VITE_APP_DOMAIN || "https://portal.st-computacion.com",
            items: items.map((item) => ({
              nombrePerfil: `Perfil #${item.idPerfilOferta}`,
              rol: "—",
              seniority: "—",
              modalidad: "—",
              duracionMeses: item.duracionMeses,
              tarifaUf: item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) : null,
              descuentoPct: item.descuentoPct ? parseFloat(item.descuentoPct) : null,
            })),
          };

          // Reintentar envío de email
          const result = await enviarNotificacionSolicitud(datosSolicitud);

          if (result.success) {
            await marcarEmailEnviado(solicitud.id);
            console.log(`[retry-email-job] Email enviado exitosamente para solicitud #${solicitud.id}`);
          } else {
            console.warn(`[retry-email-job] Fallo al reintentar email para solicitud #${solicitud.id}: ${result.error}`);
          }
        } catch (err) {
          console.error(`[retry-email-job] Error procesando solicitud #${solicitud.id}:`, err);
        }
      }
    } catch (err) {
      console.error("[retry-email-job] Error en el ciclo de retry:", err);
    }
  };

  // Ejecutar el job periódicamente
  setInterval(retryEmailJob, RETRY_INTERVAL_MS);
  // También ejecutar una vez al iniciar (con delay de 30s para esperar que la BD esté lista)
  setTimeout(retryEmailJob, 30_000);
  console.log(`[retry-email-job] Job iniciado. Intervalo: ${RETRY_INTERVAL_MS / 1000}s`);
}

startServer().catch(console.error);
