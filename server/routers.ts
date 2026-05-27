import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createPerfilOferta,
  createSolicitud,
  getAllIdiomas,
  getAllPerfilesAdmin,
  getAllSkills,
  getAllSolicitudes,
  getAllSolicitudesConDetalle,
  getEstadisticas,
  getPerfilPublicoById,
  getPerfilesPublicos,
  getPerfilesConSimilares,
  searchSkillsByQuery,
  updatePerfilOferta,
  upsertIdiomaBatch,
  upsertPerfilBatch,
  upsertSkillBatch,
} from "./db";

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Solo administradores pueden realizar esta acción" });
  }
  return next({ ctx });
});

const skillItemSchema = z.object({
  idSkill: z.number().int().positive(),
  nivelRequerido: z.enum(["basico", "medio", "avanzado", "experto"]).optional(),
});

const idiomaItemSchema = z.object({
  idIdioma: z.number().int().positive(),
  nivelRequerido: z.enum(["basico", "intermedio", "avanzado", "nativo"]).optional(),
});

const perfilBaseSchema = z.object({
  nombrePerfil: z.string().min(3).max(200),
  tipoRol: z.enum(["Developer", "Arquitecto", "Ingeniero de Software", "Ingeniero DevOps", "AI Developer", "Data Scientist", "Analista"]),
  seniority: z.enum(["Jr", "Semi Sr", "Sr", "Lead"]),
  descripcionComercial: z.string().optional(),
  modalidad: z.enum(["remoto", "hibrido", "presencial"]),
  tipoContrato: z.enum(["staffing_dedicado", "proyecto", "outsourcing"]).optional(),
  tarifaUfMin: z.number().positive(),
  tarifaUfMax: z.number().positive(),
  tiempoOnboardingDias: z.number().int().positive().optional(),
  industriasObjetivo: z.string().optional(),
  estadoPublicacion: z.enum(["activo", "oculto", "borrador"]).optional(),
  externalId: z.string().max(100).optional(),
  origenIngesta: z.string().max(100).optional(),
  skills: z.array(skillItemSchema).optional(),
  idiomas: z.array(idiomaItemSchema).optional(),
}).refine((d) => d.tarifaUfMin <= d.tarifaUfMax, {
  message: "tarifa_uf_min debe ser menor o igual a tarifa_uf_max",
  path: ["tarifaUfMin"],
});

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  public: router({
    listarPerfiles: publicProcedure
      .input(z.object({
        tipoRol: z.string().optional(),
        seniority: z.string().optional(),
        modalidad: z.string().optional(),
        tarifaMin: z.number().optional(),
        tarifaMax: z.number().optional(),
      }).optional())
      .query(async ({ input }) => getPerfilesPublicos(input ?? {})),

    getPerfilById: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input }) => {
        const perfil = await getPerfilPublicoById(input.id);
        if (!perfil) throw new TRPCError({ code: "NOT_FOUND", message: "Perfil no encontrado" });
        return perfil;
      }),

    listarSkills: publicProcedure.query(getAllSkills),
    listarIdiomas: publicProcedure.query(getAllIdiomas),

    // Autocomplete de skills: busca por texto parcial con debounce en el frontend
    autocompleteSkills: publicProcedure
      .input(z.object({ query: z.string().max(100), limit: z.number().int().min(1).max(20).optional() }))
      .query(async ({ input }) => searchSkillsByQuery(input.query, input.limit ?? 10)),

    // Búsqueda con lógica de relajación: exacta → seniority ±1 → cualquier modo
    // Soporta sortBy, page y pageSize para ordenamiento y paginación
    buscarPerfiles: publicProcedure
      .input(z.object({
        tipoRol: z.string().optional(),
        seniority: z.string().optional(),
        modalidad: z.string().optional(),
        skillIds: z.array(z.number().int().positive()).optional(),
        tarifaMin: z.number().optional(),
        tarifaMax: z.number().optional(),
        sortBy: z.enum(['tarifaAsc', 'tarifaDesc', 'onboardingAsc', 'reciente']).optional(),
        page: z.number().int().positive().optional(),
        pageSize: z.number().int().positive().max(50).optional(),
      }).optional())
      .query(async ({ input }) => getPerfilesConSimilares(input ?? {})),

    // Indicadores en tiempo real para el landing page
    getEstadisticas: publicProcedure.query(getEstadisticas),

    enviarSolicitud: publicProcedure
      .input(z.object({
        descripcionProyecto: z.string().optional(),
        emailContacto: z.string().email().optional(),
        nombreContacto: z.string().optional(),
        empresa: z.string().optional(),
        telefono: z.string().optional(),
        items: z.array(z.object({
          idPerfilOferta: z.number().int().positive(),
          duracionMeses: z.number().int().min(1).max(60),
          tarifaUfAplicada: z.number().positive().optional(),
          descuentoPct: z.number().min(0).max(100).optional(),
        })).min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const id = await createSolicitud(input);

          // Disparar notificación SMTP + registro CRM de forma asíncrona (fire-and-forget)
          // No bloqueamos la respuesta al cliente; si falla, se loguea internamente
          const dominio = `${ctx.req.protocol}://${ctx.req.headers.host}`;
          fetch(`http://localhost:${process.env.PORT || 3000}/api/actions/notificar-solicitud`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ solicitudId: id, dominio }),
          }).catch((err) =>
            console.error("[enviarSolicitud] Error al disparar notificación:", err)
          );

          return { success: true, solicitudId: id, message: "Solicitud enviada. Te contactaremos en menos de 24 horas." };
        } catch (err) {
          // Log técnico interno con detalle completo
          console.error("[enviarSolicitud] Error al crear solicitud:", err);
          // Mensaje amigable al frontend
          const userMessage = err instanceof Error && !err.message.includes("Failed query")
            ? err.message
            : "No se pudo agregar el perfil a la solicitud. Intenta nuevamente. Si el problema persiste, contacta soporte.";
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: userMessage,
          });
        }
      }),
  }),

  ingesta: router({
    crearPerfil: adminProcedure
      .input(perfilBaseSchema)
      .mutation(async ({ input, ctx }) => {
        const id = await createPerfilOferta({
          ...input,
          origenIngesta: input.origenIngesta ?? "admin_ui",
          usuarioModificacion: ctx.user.name ?? ctx.user.email ?? "admin",
        });
        return { success: true, id, message: "Perfil creado correctamente" };
      }),

    actualizarPerfil: adminProcedure
      .input(z.object({
        id: z.number().int().positive(),
        data: perfilBaseSchema.partial(),
      }))
      .mutation(async ({ input, ctx }) => {
        await updatePerfilOferta(input.id, {
          ...input.data,
          origenIngesta: input.data.origenIngesta ?? "admin_ui",
          usuarioModificacion: ctx.user.name ?? ctx.user.email ?? "admin",
        });
        return { success: true, id: input.id, message: "Perfil actualizado correctamente" };
      }),

    cambiarEstado: adminProcedure
      .input(z.object({
        id: z.number().int().positive(),
        estadoPublicacion: z.enum(["activo", "oculto", "borrador"]),
      }))
      .mutation(async ({ input, ctx }) => {
        await updatePerfilOferta(input.id, {
          estadoPublicacion: input.estadoPublicacion,
          origenIngesta: "admin_ui",
          usuarioModificacion: ctx.user.name ?? ctx.user.email ?? "admin",
        });
        return { success: true, id: input.id, estadoPublicacion: input.estadoPublicacion };
      }),

    batchPerfiles: adminProcedure
      .input(z.object({
        perfiles: z.array(z.intersection(
          perfilBaseSchema,
          z.object({ externalId: z.string().min(1).max(100) })
        )).min(1),
        origenIngesta: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const results = await upsertPerfilBatch(input.perfiles.map((p) => ({
          ...p,
          origenIngesta: input.origenIngesta ?? p.origenIngesta ?? "batch",
          usuarioModificacion: ctx.user.name ?? ctx.user.email ?? "admin",
        })));
        return { success: true, results, total: results.length };
      }),

    batchSkills: adminProcedure
      .input(z.object({
        skills: z.array(z.object({
          nombreSkill: z.string().min(1).max(150),
          categoria: z.enum(["backend", "frontend", "data", "cloud", "devops", "qa", "gestion", "ia", "mobile", "seguridad", "otro"]),
        })).min(1),
      }))
      .mutation(async ({ input }) => {
        const results = await upsertSkillBatch(input.skills);
        return { success: true, results, total: results.length };
      }),

    batchIdiomas: adminProcedure
      .input(z.object({
        idiomas: z.array(z.object({
          nombreIdioma: z.string().min(1).max(100),
          codigoIso: z.string().max(10).optional(),
        })).min(1),
      }))
      .mutation(async ({ input }) => {
        const results = await upsertIdiomaBatch(input.idiomas);
        return { success: true, results, total: results.length };
      }),
  }),

  admin: router({
    listarPerfiles: adminProcedure.query(getAllPerfilesAdmin),
    listarSolicitudes: adminProcedure.query(getAllSolicitudesConDetalle),
    listarSkills: adminProcedure.query(getAllSkills),
    listarIdiomas: adminProcedure.query(getAllIdiomas),
  }),
});

export type AppRouter = typeof appRouter;
