/**
 * Vercel Serverless Function — POST /api/actions/notificar-solicitud
 * Envía email SMTP + crea registro CRM cuando se recibe una solicitud.
 *
 * En Vercel (serverless) no hay setInterval, por lo que la lógica de retry
 * se maneja vía Vercel Cron Jobs (ver vercel.json).
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { enviarNotificacionSolicitud, type DatosSolicitud } from "../../server/emailService";
import {
  getSolicitudCompleta,
  crearRegistroCrm,
  actualizarFlagEmailSolicitud,
} from "../../server/db";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { solicitudId, dominio } = req.body as { solicitudId?: unknown; dominio?: string };

  const id = Number(solicitudId);
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, error: "solicitudId inválido o ausente" });
  }

  // Responder inmediatamente
  res.json({ success: true, message: "Acción de notificación iniciada" });

  // Ejecutar la lógica de notificación
  try {
    const data = await getSolicitudCompleta(id);
    if (!data) {
      console.error(`[notificar-solicitud] Solicitud #${id} no encontrada en BD`);
      return;
    }

    const { solicitud, items } = data;

    const montoEstimadoUf = items.reduce((sum, item) => {
      return sum + (item.tarifaUfAplicada ? parseFloat(item.tarifaUfAplicada) * item.duracionMeses : 0);
    }, 0);

    const datosSolicitud: DatosSolicitud = {
      solicitudId: id,
      fechaCreacion: solicitud.createdAt,
      nombreContacto: solicitud.nombreContacto,
      emailContacto: solicitud.emailContacto,
      empresa: solicitud.empresa,
      descripcionProyecto: solicitud.descripcionProyecto,
      montoEstimadoUf,
      dominio: dominio || process.env.VITE_APP_DOMAIN || "https://staffing-portal.vercel.app",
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

    const emailResult = await enviarNotificacionSolicitud(datosSolicitud);
    await actualizarFlagEmailSolicitud(id, emailResult.success);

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
      `[notificar-solicitud] Completado para solicitud #${id}: email=${emailResult.success ? "OK" : "FAIL"}`
    );
  } catch (err) {
    console.error(`[notificar-solicitud] Error inesperado para solicitud #${id}:`, err);
  }
}
