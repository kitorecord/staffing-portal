/**
 * EmailService - Servicio de notificación SMTP para el Portal Staffing IT
 * Envía notificaciones cuando se crea una nueva solicitud de perfiles.
 *
 * Configuración via variables de entorno:
 *   SMTP_HOST     - Servidor SMTP (ej: smtp.gmail.com)
 *   SMTP_PORT     - Puerto SMTP (ej: 587 para TLS, 465 para SSL)
 *   SMTP_USER     - Usuario SMTP
 *   SMTP_PASSWORD - Contraseña SMTP
 *   SMTP_FROM     - Dirección de origen (ej: "Portal ST <noreply@st-computacion.com>")
 *   SMTP_TO       - Dirección de destino por defecto (ej: contacto.outsourcing@st-computacion.com)
 */

import nodemailer from "nodemailer";

// ─────────────────────────────────────────────
// Tipos de datos para la notificación
// ─────────────────────────────────────────────
export interface ItemSolicitud {
  nombrePerfil: string;
  rol: string;
  seniority: string;
  modalidad: string;
  duracionMeses: number;
  tarifaUf: number | null;
  descuentoPct: number | null;
}

export interface DatosSolicitud {
  solicitudId: number;
  fechaCreacion: Date;
  nombreContacto: string | null;
  emailContacto: string | null;
  empresa: string | null;
  telefono?: string | null;
  descripcionProyecto: string | null;
  items: ItemSolicitud[];
  montoEstimadoUf: number;
  dominio: string; // Para construir el link al panel interno
}

// ─────────────────────────────────────────────
// Configuración SMTP desde variables de entorno
// ─────────────────────────────────────────────
function getSmtpConfig() {
  return {
    host: process.env.SMTP_HOST || "",
    port: parseInt(process.env.SMTP_PORT || "587", 10),
    secure: parseInt(process.env.SMTP_PORT || "587", 10) === 465,
    auth: {
      user: process.env.SMTP_USER || "",
      pass: process.env.SMTP_PASSWORD || "",
    },
  };
}

function isSmtpConfigured(): boolean {
  return !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASSWORD
  );
}

// ─────────────────────────────────────────────
// Construcción del cuerpo HTML del correo
// ─────────────────────────────────────────────
function buildEmailHtml(datos: DatosSolicitud): string {
  const fechaStr = datos.fechaCreacion.toLocaleString("es-CL", {
    timeZone: "America/Santiago",
    dateStyle: "full",
    timeStyle: "short",
  });

  const itemsHtml = datos.items
    .map(
      (item) => `
    <tr style="border-bottom: 1px solid #eee;">
      <td style="padding: 10px 8px; font-weight: 600; color: #2d3748;">${item.nombrePerfil}</td>
      <td style="padding: 10px 8px; color: #4a5568;">${item.rol}</td>
      <td style="padding: 10px 8px; color: #4a5568;">${item.seniority}</td>
      <td style="padding: 10px 8px; color: #4a5568;">${item.modalidad}</td>
      <td style="padding: 10px 8px; color: #4a5568;">${item.duracionMeses} mes${item.duracionMeses !== 1 ? "es" : ""}</td>
      <td style="padding: 10px 8px; color: #2d3748; font-weight: 600;">${item.tarifaUf ? `${item.tarifaUf.toFixed(1)} UF` : "—"}</td>
      <td style="padding: 10px 8px; color: ${item.descuentoPct && item.descuentoPct > 0 ? "#38a169" : "#718096"};">
        ${item.descuentoPct && item.descuentoPct > 0 ? `${item.descuentoPct}%` : "—"}
      </td>
    </tr>`
    )
    .join("");

  const panelUrl = `${datos.dominio}/admin`;

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nueva solicitud de perfiles - Portal Autoservicio ST</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f7f8fa; font-family: Arial, sans-serif;">
  <div style="max-width: 700px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
    
    <!-- Header -->
    <div style="background: #FF8C00; padding: 24px 32px; display: flex; align-items: center;">
      <div>
        <h1 style="margin: 0; color: #fff; font-size: 20px; font-weight: 700;">
          Nueva solicitud de perfiles
        </h1>
        <p style="margin: 4px 0 0; color: rgba(255,255,255,0.85); font-size: 14px;">
          Origen: Portal Autoservicio ST
        </p>
      </div>
    </div>

    <!-- Cuerpo -->
    <div style="padding: 32px;">
      
      <!-- Identificación de la solicitud -->
      <div style="background: #fff8f0; border-left: 4px solid #FF8C00; padding: 16px 20px; border-radius: 4px; margin-bottom: 24px;">
        <p style="margin: 0 0 4px; font-size: 13px; color: #718096; text-transform: uppercase; letter-spacing: 0.5px;">ID de Solicitud</p>
        <p style="margin: 0; font-size: 22px; font-weight: 700; color: #2d3748;">#${datos.solicitudId}</p>
        <p style="margin: 6px 0 0; font-size: 13px; color: #718096;">${fechaStr}</p>
      </div>

      <!-- Datos del solicitante -->
      <h2 style="font-size: 16px; color: #2d3748; margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid #f0f0f0;">
        Datos del solicitante
      </h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 28px;">
        <tr>
          <td style="padding: 6px 0; color: #718096; font-size: 14px; width: 140px;">Nombre:</td>
          <td style="padding: 6px 0; color: #2d3748; font-size: 14px; font-weight: 600;">${datos.nombreContacto || "No indicado"}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #718096; font-size: 14px;">Email:</td>
          <td style="padding: 6px 0; color: #2d3748; font-size: 14px;">${datos.emailContacto || "No indicado"}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #718096; font-size: 14px;">Empresa:</td>
          <td style="padding: 6px 0; color: #2d3748; font-size: 14px;">${datos.empresa || "No indicada"}</td>
        </tr>
        ${datos.telefono ? `
        <tr>
          <td style="padding: 6px 0; color: #718096; font-size: 14px;">Teléfono:</td>
          <td style="padding: 6px 0; color: #2d3748; font-size: 14px;">${datos.telefono}</td>
        </tr>` : ""}
      </table>

      <!-- Perfiles solicitados -->
      <h2 style="font-size: 16px; color: #2d3748; margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid #f0f0f0;">
        Perfiles solicitados (${datos.items.length})
      </h2>
      <div style="overflow-x: auto; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <thead>
            <tr style="background: #f7f8fa;">
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Perfil</th>
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Rol</th>
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Seniority</th>
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Modalidad</th>
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Duración</th>
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Tarifa UF</th>
              <th style="padding: 10px 8px; text-align: left; color: #718096; font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Descuento</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
      </div>

      <!-- Monto estimado -->
      <div style="background: #f0fff4; border: 1px solid #c6f6d5; border-radius: 6px; padding: 16px 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center;">
        <span style="color: #276749; font-size: 14px; font-weight: 600;">Monto estimado total:</span>
        <span style="color: #276749; font-size: 20px; font-weight: 700;">${datos.montoEstimadoUf.toFixed(1)} UF</span>
      </div>

      ${datos.descripcionProyecto ? `
      <!-- Comentarios del cliente -->
      <h2 style="font-size: 16px; color: #2d3748; margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid #f0f0f0;">
        Descripción del proyecto
      </h2>
      <div style="background: #f7f8fa; border-radius: 6px; padding: 16px; margin-bottom: 24px; color: #4a5568; font-size: 14px; line-height: 1.6;">
        ${datos.descripcionProyecto}
      </div>` : ""}

      <!-- Link al panel interno -->
      <div style="text-align: center; margin-top: 28px; padding-top: 24px; border-top: 2px solid #f0f0f0;">
        <a href="${panelUrl}" 
           style="display: inline-block; background: #FF8C00; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-weight: 700; font-size: 15px;">
          Ver detalle en panel interno
        </a>
        <p style="margin: 12px 0 0; font-size: 12px; color: #a0aec0;">
          ${panelUrl}
        </p>
      </div>

    </div>

    <!-- Footer -->
    <div style="background: #f7f8fa; padding: 16px 32px; text-align: center; border-top: 1px solid #eee;">
      <p style="margin: 0; font-size: 12px; color: #a0aec0;">
        Portal Staffing IT Autoservicio · ST personas, procesos, tecnología
      </p>
    </div>

  </div>
</body>
</html>`;
}

// ─────────────────────────────────────────────
// Método principal: enviarNotificacionSolicitud
// ─────────────────────────────────────────────
export async function enviarNotificacionSolicitud(
  datos: DatosSolicitud
): Promise<{ success: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    const msg =
      "[EmailService] SMTP no configurado. Omitiendo envío de notificación. Configure SMTP_HOST, SMTP_USER y SMTP_PASSWORD.";
    console.warn(msg);
    return { success: false, error: "SMTP no configurado" };
  }

  const smtpConfig = getSmtpConfig();
  const transporter = nodemailer.createTransport(smtpConfig);

  const from =
    process.env.SMTP_FROM || `"Portal ST" <${process.env.SMTP_USER}>`;
  const to =
    process.env.SMTP_TO || "contacto.outsourcing@st-computacion.com";

  const subject = `Nueva solicitud de perfiles desde Portal Autoservicio ST [#${datos.solicitudId}]`;
  const html = buildEmailHtml(datos);

  // Texto plano de fallback
  const text = [
    `Origen de la solicitud: Portal Autoservicio ST`,
    `ID de solicitud: #${datos.solicitudId}`,
    `Fecha: ${datos.fechaCreacion.toISOString()}`,
    ``,
    `--- Datos del solicitante ---`,
    `Nombre: ${datos.nombreContacto || "No indicado"}`,
    `Email: ${datos.emailContacto || "No indicado"}`,
    `Empresa: ${datos.empresa || "No indicada"}`,
    datos.telefono ? `Teléfono: ${datos.telefono}` : "",
    ``,
    `--- Perfiles solicitados ---`,
    ...datos.items.map(
      (item, i) =>
        `${i + 1}. ${item.nombrePerfil} | ${item.rol} ${item.seniority} | ${item.modalidad} | ${item.duracionMeses} mes(es) | ${item.tarifaUf ? `${item.tarifaUf.toFixed(1)} UF` : "—"}${item.descuentoPct && item.descuentoPct > 0 ? ` (-${item.descuentoPct}%)` : ""}`
    ),
    ``,
    `Monto estimado total: ${datos.montoEstimadoUf.toFixed(1)} UF`,
    datos.descripcionProyecto
      ? `\nDescripción del proyecto:\n${datos.descripcionProyecto}`
      : "",
    ``,
    `Ver detalle en panel interno: ${datos.dominio}/admin`,
  ]
    .filter((l) => l !== "")
    .join("\n");

  try {
    await transporter.sendMail({ from, to, subject, html, text });
    console.log(
      `[EmailService] Notificación enviada exitosamente para solicitud #${datos.solicitudId} → ${to}`
    );
    return { success: true };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(
      `[EmailService] Error al enviar notificación para solicitud #${datos.solicitudId}:`,
      errorMsg
    );
    return { success: false, error: errorMsg };
  }
}
