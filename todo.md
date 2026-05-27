# Portal ST Staffing IT - TODO

## Demo Autoservicio (Frontend)
- [x] Home con hero, propuesta de valor y CTA "Buscar Perfiles"
- [x] Listado de perfiles con filtros (Rol, Seniority, Modo)
- [x] Cards de perfiles en tres zonas horizontales (izquierda/centro/derecha)
- [x] Ficha de perfil con skills, tarifa y botón "Agregar al carrito"
- [x] Carrito de solicitud con duración configurable
- [x] Confirmación de solicitud enviada
- [x] Descuentos progresivos (10% a 6 meses, 20% a 12 meses)
- [x] Nombres de especialistas ocultos
- [x] Email de contacto: contacto.outsourcing@st-computacion.com
- [x] Copy actualizado: "condiciones claras y sin fricción"
- [x] Bullets actualizados con descripción detallada
- [x] Imagen hero profesional generada e integrada
- [x] Roles: Developer, Arquitecto, Ingeniero de Software, Ingeniero DevOps, AI Developer, Data Scientist, Analista
- [x] Título: "Portal Staffing IT Autoservicio" (cambio de Outsourcing a Staffing)

## Base de Datos y API (Backend)
- [x] Actualización a full-stack (db, server, user)
- [x] Esquema relacional: perfiles_oferta, skills, idiomas, solicitudes, etc.
- [x] Migración ejecutada (pnpm db:push)
- [x] Seed de datos: 10 perfiles, 37 skills, 3 idiomas, 40 relaciones skill, 16 idiomas
- [x] API pública: listarPerfiles, getPerfilById, enviarSolicitud
- [x] API de ingesta: crearPerfil, actualizarPerfil, cambiarEstado, batchPerfiles
- [x] Módulo admin: listarPerfiles, listarSolicitudes, listarSkills, listarIdiomas
- [x] Integración frontend con API real (ProfilesList, ProfileDetail, Cart)
- [x] Módulo Admin UI (/admin)

## Pendiente
- [ ] Vitest: tests para endpoints de API
- [ ] Módulo Admin: formulario de edición de perfil completo
- [ ] Notificación al owner cuando llega una solicitud

## Ajuste Modelo Comercial (sin disponibilidad/stock)
- [x] Actualizar esquema BD: sin campos disponibilidad/stock (ya estaba correcto)
- [x] Confirmar campos: nombre_perfil, tipo_contrato, external_id, tiempo_onboarding_estandar (SLA comercial)
- [x] Actualizar API de ingesta: payloads sin campos disponibilidad
- [x] Actualizar API pública: confirmado que no filtra por stock
- [x] Actualizar portal: reemplazar texto disponibilidad por promesa comercial de onboarding
- [x] Generar documentación técnica: modelo de datos, scripts SQL, endpoints, consideraciones

## Mejoras UX Catálogo (Feb 2026)
- [x] Lógica fallback: mostrar perfiles sugeridos cuando filtros no tienen coincidencias exactas
- [x] Mensaje "No encontramos coincidencias exactas. Te mostramos perfiles similares."
- [x] Actualizar título: "Catálogo de Perfiles Especialistas TI"
- [x] Actualizar subtítulo: "Especialistas para proyectos de desarrollo, arquitectura, datos y QA."

## Seeding Completo Catálogo (Feb 2026)
- [x] Analizar todas las combinaciones de filtros (rol x seniority x modalidad)
- [x] Crear script seed-full-catalog.mjs con producto cartesiano completo
- [x] Ejecutar seeding en BD de demo
- [x] Verificar que ninguna combinación devuelve cero resultados
- [x] Documentar cuántos perfiles se crean y cómo mantener el seeding

## Bug Fix: NaN en id_solicitud (Feb 2026)
- [x] Diagnosticar origen del NaN en flujo de creación de solicitud
- [x] Corregir manejo de insertId en db.ts (Drizzle devuelve array [ResultSetHeader, null])
- [x] Agregar validaciones numéricas antes de insert solicitud_items
- [x] Mejorar mensaje de error en UI (amigable vs. técnico)

## Notificación SMTP + CRM Pendiente (Feb 2026)
- [x] Agregar tabla integracion_pendiente_crm al schema de BD
- [x] Agregar campo email_notificacion_enviado a tabla solicitudes
- [x] Ejecutar db:push para migrar cambios
- [x] Crear server/emailService.ts con EmailService y enviarNotificacionSolicitud()
- [x] Crear funciones getSolicitudCompleta, crearRegistroCrm, actualizarFlagEmailSolicitud en server/db.ts
- [x] Crear endpoint POST /api/actions/notificar-solicitud en server/_core/index.ts
- [x] Integrar llamada asíncrona al endpoint desde enviarSolicitud en routers.ts
- [ ] Configurar secrets SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, SMTP_TO)

## Mejora 1: Panel de Solicitudes en Admin (Feb 2026)
- [x] Actualizar API admin: getAllSolicitudesConDetalle (incluir items, email_notificacion_enviado, CRM)
- [x] Actualizar Admin.tsx: tab "Solicitudes" con tabla de estado email y CRM
- [x] Mostrar badge de estado: email enviado/fallido, CRM pendiente/procesado
- [x] Corregir error Zod .safeExtend() en batchPerfiles (usar z.intersection)

## Mejora 2: Formulario de Contacto Enriquecido (Feb 2026)
- [x] Agregar campos nombre, empresa, teléfono y email en Cart.tsx
- [x] Actualizar schema BD: columna telefono en tabla solicitudes
- [x] Actualizar createSolicitud en db.ts para guardar teléfono
- [x] Actualizar schema Zod en routers.ts para aceptar teléfono
- [x] Validación de email en frontend antes de enviar
- [x] Actualizar enviarSolicitud en routers.ts para aceptar teléfono
- [x] Actualizar schema BD: agregar campo teléfono a tabla solicitudes (via db:push)
- [x] Actualizar emailService.ts para incluir teléfono en el email

## Mejora 3: Retry Automático de Emails Fallidos (Feb 2026)
- [x] Crear funciones getSolicitudesSinEmail(), getItemsSolicitud(), marcarEmailEnviado() en db.ts
- [x] Crear job de retry en server/_core/index.ts (setInterval cada 5 min, máx 5 por ciclo)
- [x] Primera ejecución con delay de 30s al iniciar el servidor
- [ ] Limitar reintentos máximos (ej: 3 intentos)
- [ ] Agregar campo retry_count a tabla solicitudes o tabla separada

## Mejoras UX Página de Perfiles (Ronda 2)
- [x] Contador de resultados en vivo: "Mostrando X de 94 perfiles"
- [x] Búsqueda por texto libre (skill, tecnología, palabra clave)
- [x] Chips de filtros activos con botón [x] para limpiar individualmente
- [x] Reorganizar seniority en orden ascendente (Jr, Semi Sr, Sr, Lead) como chips en fila
- [x] Modo de trabajo como pill buttons horizontales (Remoto / Híbrido / Presencial)
- [x] Presets de equipos típicos (Equipo Desarrollo Web, Arquitectura & DevOps)
- [x] Deshabilitar/grizar opciones de filtro sin resultados (o mostrar banner de perfiles similares)

## Rediseño Hero Home (Mar 2026)
- [x] Hero ocupa 100vh: botón CTA visible sin scroll en desktop y móvil
- [x] Header fijo 64px, hero usa calc(100vh - 64px)
- [x] Logo ST protegido: h-10 w-auto sin transformaciones
- [x] Layout responsivo: 1 columna móvil, 2 columnas desktop
- [x] Badge animado "Staffing TI Verificado"
- [x] Value props compactos con CheckCircle2
- [x] Botón secundario "Contactar equipo"
- [x] Social proof: 94 especialistas, roles, modalidades
- [x] Imagen hero oculta en móvil, visible en desktop con max-h controlado

## Mejoras Jerarquía Visual Hero (Mar 2026)
- [x] Botón primario "Buscar Perfiles": pill (rounded-full), naranjo, padding horizontal generoso, altura moderna
- [x] Botón secundario "Hablar con un experto": fondo blanco, borde naranjo, texto naranjo, mismo border-radius
- [x] Subtítulo bajo botón secundario: "Respuesta en menos de 24 horas" en gris pequeño
- [x] Hover primario: naranjo más oscuro + sombra suave
- [x] Hover secundario: fondo naranjo tint 5-10%, texto naranjo
- [x] Espaciado extra entre bullets y bloque de botones
- [x] Subtítulo hero con font-weight 500 (más prominente)
- [x] Verificar consistencia desktop y móvil

## Mejoras Jerarquía Visual Hero (Mar 2026)
- [x] Botón primario "Buscar Perfiles": pill (rounded-full), naranjo, padding horizontal generoso, altura moderna
- [x] Botón secundario "Hablar con un experto": fondo blanco, borde naranjo, texto naranjo, mismo border-radius
- [x] Subtítulo bajo botón secundario: "Respuesta en menos de 24 horas" en gris pequeño
- [x] Hover primario: naranjo más oscuro + sombra suave
- [x] Hover secundario: fondo naranjo tint 5-10%, texto naranjo
- [x] Espaciado extra entre bullets y bloque de botones
- [x] Subtítulo hero con font-weight 500 (más prominente)
- [x] Verificar consistencia desktop y móvil

## Mejoras Catálogo de Perfiles - UX SaaS (Mar 2026)
- [x] Hook useFiltersStore centralizado (FiltersState: roles, seniorities, modes, skills, presets, searchText)
- [x] Componentes reutilizables FilterChip y FilterChipsBar
- [x] Chips de filtros activos bajo el título con botón "Limpiar filtros"
- [x] Presets con estado visual "seleccionado" (borde naranjo) y chip "Equipo: X"
- [x] Presets se desmarcan/marcan como "customizado" si el usuario modifica filtros manualmente
- [x] Endpoint GET /api/skills?query=<texto> con índice en BD
- [x] Autocomplete de skills con debounce 250ms, selección múltiple, chips dentro del input
- [x] Loading y error states en el autocomplete
- [x] Búsqueda relajada: searchExact → si 0 → searchSimilar con reglas de relajación de seniority
- [x] Flag similarResults en respuesta + banner "Te mostramos perfiles similares"
- [x] Sincronización de filtros con URL query params (/perfiles?role=Developer&seniority=Sr...)
- [x] Skeletons de carga en el listado de perfiles

## Ajustes UI (Mar 2026)
- [x] Comentar (deshabilitar) bloque "Buscar por skill o tecnología" en sidebar del catálogo
- [x] Menú hamburguesa móvil: drawer lateral con links Home, Profiles, Contact

## Mejoras Completas Portal (Mar 2026)

### Backend
- [x] Ordenamiento en buscarPerfiles: tarifaAsc, tarifaDesc, onboardingAsc, reciente
- [x] Paginación en buscarPerfiles: page + pageSize, devuelve totalPages
- [x] Endpoint getEstadisticas: total activos, onboarding promedio, última actualización

### Catálogo de Perfiles
- [x] Selector "Ordenar por" en encabezado del panel de resultados
- [x] Paginación: 12 por página con controles Anterior/Siguiente
- [x] Botón "Solicitar perfil" directo en cada tarjeta (modal pre-completado)
- [x] Comparador: selección múltiple (hasta 3) + tabla comparativa lado a lado
- [x] Botón "Copiar enlace de búsqueda" que serializa filtros en URL

### Home / Landing
- [x] Formulario de contacto modal (nombre, empresa, cargo, mensaje) con notificación al owner
- [x] Sección "Cómo funciona" (3 pasos: Busca → Solicita → Onboarding)
- [x] Sección de testimonios (3 frases con empresa y rol)
- [x] Indicadores en tiempo real: total especialistas, onboarding promedio, último onboarding

### Tests
- [x] Tests vitest para getEstadisticas y buscarPerfiles con paginación/ordenamiento (34 tests pasan)
