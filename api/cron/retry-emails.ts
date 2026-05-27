/**
 * Vercel Cron Job — /api/cron/retry-emails
 * Reintenta el envío de emails fallidos cada 5 minutos.
 *
 * Configurado en vercel.json:
 *   { "path": "/api/cron/retry-emails", "schedule": "*/5 * * * *" }
 *
 * Vercel ejecuta este endpoint automáticamente según el schedule.
 * Solo acepta requests con el header Authorization: Bearer CRON_SECRET
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { enviarNotificacionSolicitud, type DatosSolicitud } from "../../server/emailService";
import {
  getSolicitudesSinEmail,
  getItemsSolicitud,
  marcarEmailEnviado,
} from "../../server/db";

const MAX_RETRIES_PER_CYCLE = 10;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Verificar que la request viene de Vercel Cron (o de un admin autorizado)
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const pendientes = await getSolicitudesSinEmail(MAX_RETRIES_PER_CYCLE);

    if (pendientes.length === 0) {
      return res.json({ success: true, processed: 0, message: "No hay emails pendientes" });
    }

    console.log(`[retry-emails] Procesando ${pendientes.length} solicitud(es) sin email...`);

    let exitosos = 0;
    let fallidos = 0;

    for (const solicitud of pendientes) {
      try {
        const items = await getItemsSolicitud(solicitud.id);

        const montoEstimadoUf = items.reduce((sum: number, item: any) => {
          return sum + (item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) * item.duracionMeses : 0);
        }, 0);

        const datosSolicitud: DatosSolicitud = {
          solicitudId: solicitud.id,
          fechaCreacion: solicitud.createdAt,
          nombreContacto: solicitud.nombreContacto,
          emailContacto: solicitud.emailContacto,
          empresa: solicitud.empresa,
          descripcionProyecto: solicitud.descripcionProyecto,
          montoEstimadoUf,
          dominio: process.env.VITE_APP_DOMAIN || "https://staffing-portal.vercel.app",
          items: items.map((item: any) => ({
            nombrePerfil: item.nombrePerfil || `Perfil #${item.idPerfilOferta}`,
            rol: item.tipoRol || "—",
            seniority: item.seniority || "—",
            modalidad: item.modalidad || "—",
            duracionMeses: item.duracionMeses,
            tarifaUf: item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) : null,
            descuentoPct: item.descuentoPct ? parseFloat(item.descuentoPct) : null,
          })),
        };

        const result = await enviarNotificacionSolicitud(datosSolicitud);

        if (result.success) {
          await marcarEmailEnviado(solicitud.id);
          exitosos++;
          console.log(`[retry-emails] Email enviado para solicitud #${solicitud.id}`);
        } else {
          fallidos++;
          console.warn(`[retry-emails] Fallo al enviar email para solicitud #${solicitud.id}: ${result.error}`);
        }
      } catch (err) {
        fallidos++;
        console.error(`[retry-emails] Error procesando solicitud #${solicitud.id}:`, err);
      }
    }

    return res.json({
      success: true,
      processed: pendientes.length,
      exitosos,
      fallidos,
    });
  } catch (err) {
    console.error("[retry-emails] Error en el ciclo de retry:", err);
    return res.status(500).json({ success: false, error: String(err) });
  }
}
