# Catálogo de Perfiles de Oferta TI — Documentación Técnica

**Portal ST Staffing IT Autoservicio**
**Versión:** 1.0 | **Fecha:** Febrero 2026

---

## Introducción

Este documento describe el diseño del **Catálogo de Perfiles de Oferta TI**, que es el núcleo del Portal Staffing IT Autoservicio de ST. El catálogo es un listado **puramente comercial** de perfiles tipo que la empresa ofrece a sus clientes. No almacena disponibilidad, stock, ni cupos de personas. La lógica de capacidad real y asignación de candidatos se gestiona en sistemas externos al catálogo.

> **Principio fundamental:** El catálogo describe *qué* se puede contratar (rol, seniority, skills, tarifas, condiciones), no *cuánto* hay disponible en un momento dado. La validación de capacidad operativa ocurre fuera de este sistema.

---

## 1. Modelo de Datos

### 1.1 Diagrama de Entidades

```
users
  └── (autenticación y roles de admin)

skills ──────────────────┐
                         ├── perfil_oferta_skill ──── perfiles_oferta
idiomas ─────────────────┘──── perfil_oferta_idioma ──┘
                                                        │
                                               perfil_oferta_candidato
                                               (futura conexión a candidatos)

solicitudes ──── solicitud_items ──── perfiles_oferta
```

### 1.2 Tabla Principal: `perfiles_oferta`

Esta tabla almacena exclusivamente información comercial del perfil. **No contiene campos de disponibilidad, stock ni cupos.**

| Campo | Tipo | Descripción |
|---|---|---|
| `id_perfil_oferta` | INT PK AUTO | Identificador único del perfil |
| `nombre_perfil` | VARCHAR(200) | Nombre comercial del perfil (ej: "Developer Full Stack Senior") |
| `tipo_rol` | ENUM | Categoría del rol: Developer, Arquitecto, Ingeniero de Software, Ingeniero DevOps, AI Developer, Data Scientist, Analista |
| `seniority` | ENUM | Nivel de experiencia: Jr, Semi Sr, Sr, Lead |
| `descripcion_comercial` | TEXT | Descripción de la propuesta de valor del perfil |
| `modalidad` | ENUM | Forma de trabajo: remoto, hibrido, presencial |
| `tipo_contrato` | ENUM | Modalidad de contratación: staffing_dedicado, proyecto, outsourcing |
| `tarifa_uf_min` | DECIMAL(8,2) | Tarifa mensual mínima en UF |
| `tarifa_uf_max` | DECIMAL(8,2) | Tarifa mensual máxima en UF |
| `tiempo_onboarding_estandar` | INT | Promesa comercial de onboarding en días hábiles (SLA, no disponibilidad) |
| `industrias_objetivo` | TEXT | Sectores de industria donde aplica el perfil |
| `estado_publicacion` | ENUM | Estado del perfil: activo, oculto, borrador |
| `external_id` | VARCHAR(100) | ID opcional para integración con sistemas externos |
| `origen_ingesta` | VARCHAR(100) | Origen del registro: admin_ui, batch, api_externa |
| `usuario_modificacion` | VARCHAR(200) | Último usuario que modificó el perfil |
| `fecha_creacion` | TIMESTAMP | Fecha de creación automática |
| `fecha_actualizacion` | TIMESTAMP | Fecha de última actualización automática |

**Campos explícitamente ausentes:** `disponibilidad`, `stock`, `cupos_disponibles`, `fecha_disponible`, `personas_asignadas`. Estos conceptos no pertenecen al catálogo comercial.

### 1.3 Tabla: `skills`

Catálogo maestro de habilidades técnicas reutilizable entre perfiles.

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | INT PK AUTO | Identificador único |
| `nombre_skill` | VARCHAR(150) UNIQUE | Nombre del skill (ej: React, Kubernetes, Python) |
| `categoria` | ENUM | Categoría: backend, frontend, data, cloud, devops, qa, gestion, ia, mobile, seguridad, otro |
| `activo` | BOOLEAN | Indica si el skill está activo en el catálogo |
| `created_at` | TIMESTAMP | Fecha de creación |
| `updated_at` | TIMESTAMP | Fecha de actualización |

### 1.4 Tabla: `perfil_oferta_skill`

Relación M:N entre perfiles y skills, con nivel requerido.

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | INT PK AUTO | Identificador único |
| `id_perfil_oferta` | INT FK | Referencia a `perfiles_oferta.id` (CASCADE DELETE) |
| `id_skill` | INT FK | Referencia a `skills.id` (CASCADE DELETE) |
| `nivel_requerido` | ENUM | Nivel esperado: basico, medio, avanzado, experto |
| `created_at` | TIMESTAMP | Fecha de creación |

### 1.5 Tabla: `idiomas`

Catálogo maestro de idiomas.

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | INT PK AUTO | Identificador único |
| `nombre_idioma` | VARCHAR(100) UNIQUE | Nombre del idioma (ej: Español, Inglés) |
| `codigo_iso` | VARCHAR(10) | Código ISO 639-1 (ej: es, en, pt) |
| `activo` | BOOLEAN | Indica si el idioma está activo |
| `created_at` | TIMESTAMP | Fecha de creación |

### 1.6 Tabla: `perfil_oferta_idioma`

Relación M:N entre perfiles e idiomas, con nivel requerido.

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | INT PK AUTO | Identificador único |
| `id_perfil_oferta` | INT FK | Referencia a `perfiles_oferta.id` (CASCADE DELETE) |
| `id_idioma` | INT FK | Referencia a `idiomas.id` (CASCADE DELETE) |
| `nivel_requerido_idioma` | ENUM | Nivel esperado: basico, intermedio, avanzado, nativo |
| `created_at` | TIMESTAMP | Fecha de creación |

### 1.7 Tabla: `perfil_oferta_candidato` (futura)

Tabla preparada para la futura conexión entre perfiles de oferta y candidatos reales. **No almacena disponibilidad aquí**; su propósito es vincular el perfil comercial con el perfil técnico de la persona.

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | INT PK AUTO | Identificador único |
| `id_perfil_oferta` | INT FK | Referencia al perfil de oferta |
| `id_candidato_externo` | VARCHAR(100) | ID del candidato en el sistema de RRHH externo |
| `fecha_vinculacion` | TIMESTAMP | Cuándo se vinculó el candidato al perfil |
| `activo` | BOOLEAN | Si la vinculación está activa |

### 1.8 Tablas de Solicitudes

Las tablas `solicitudes` y `solicitud_items` registran las solicitudes enviadas desde el portal autoservicio. Estas tablas pertenecen al flujo comercial, no al catálogo.

---

## 2. Scripts SQL

### 2.1 Creación de Tablas

```sql
-- ============================================================
-- CATÁLOGO DE PERFILES DE OFERTA TI
-- Nota: Este catálogo NO almacena disponibilidad ni stock.
-- Es un catálogo puramente comercial de perfiles tipo.
-- ============================================================

CREATE TABLE IF NOT EXISTS skills (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nombre_skill  VARCHAR(150) NOT NULL,
  categoria     ENUM('backend','frontend','data','cloud','devops','qa','gestion','ia','mobile','seguridad','otro') NOT NULL DEFAULT 'otro',
  activo        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_skill_nombre (nombre_skill),
  INDEX idx_skill_categoria (categoria)
);

CREATE TABLE IF NOT EXISTS idiomas (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  nombre_idioma  VARCHAR(100) NOT NULL,
  codigo_iso     VARCHAR(10),
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_idioma_nombre (nombre_idioma)
);

-- Tabla principal del catálogo comercial.
-- IMPORTANTE: No contiene campos de disponibilidad, stock ni cupos.
CREATE TABLE IF NOT EXISTS perfiles_oferta (
  id_perfil_oferta          INT AUTO_INCREMENT PRIMARY KEY,
  nombre_perfil             VARCHAR(200) NOT NULL,
  tipo_rol                  ENUM('Developer','Arquitecto','Ingeniero de Software','Ingeniero DevOps','AI Developer','Data Scientist','Analista') NOT NULL,
  seniority                 ENUM('Jr','Semi Sr','Sr','Lead') NOT NULL,
  descripcion_comercial     TEXT,
  modalidad                 ENUM('remoto','hibrido','presencial') NOT NULL,
  tipo_contrato             ENUM('staffing_dedicado','proyecto','outsourcing') NOT NULL DEFAULT 'staffing_dedicado',
  tarifa_uf_min             DECIMAL(8,2) NOT NULL,
  tarifa_uf_max             DECIMAL(8,2) NOT NULL,
  -- tiempo_onboarding_estandar: promesa comercial de SLA de onboarding (días hábiles).
  -- NO indica disponibilidad real de personas; es una promesa de proceso.
  tiempo_onboarding_estandar INT NOT NULL DEFAULT 2,
  industrias_objetivo       TEXT,
  estado_publicacion        ENUM('activo','oculto','borrador') NOT NULL DEFAULT 'borrador',
  external_id               VARCHAR(100),
  origen_ingesta            VARCHAR(100) DEFAULT 'admin_ui',
  usuario_modificacion      VARCHAR(200),
  created_at                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_perfil_external_id (external_id),
  INDEX idx_perfil_tipo_rol (tipo_rol),
  INDEX idx_perfil_seniority (seniority),
  INDEX idx_perfil_modalidad (modalidad),
  INDEX idx_perfil_estado (estado_publicacion),
  INDEX idx_perfil_tarifa_min (tarifa_uf_min),
  INDEX idx_perfil_tarifa_max (tarifa_uf_max),
  CONSTRAINT chk_tarifa CHECK (tarifa_uf_min <= tarifa_uf_max)
);

CREATE TABLE IF NOT EXISTS perfil_oferta_skill (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  id_perfil_oferta INT NOT NULL,
  id_skill         INT NOT NULL,
  nivel_requerido  ENUM('basico','medio','avanzado','experto') NOT NULL DEFAULT 'medio',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_perfil_skill_unique (id_perfil_oferta, id_skill),
  INDEX idx_perfil_skill_perfil (id_perfil_oferta),
  INDEX idx_perfil_skill_skill (id_skill),
  FOREIGN KEY (id_perfil_oferta) REFERENCES perfiles_oferta(id_perfil_oferta) ON DELETE CASCADE,
  FOREIGN KEY (id_skill) REFERENCES skills(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS perfil_oferta_idioma (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  id_perfil_oferta      INT NOT NULL,
  id_idioma             INT NOT NULL,
  nivel_requerido_idioma ENUM('basico','intermedio','avanzado','nativo') NOT NULL DEFAULT 'intermedio',
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_perfil_idioma_unique (id_perfil_oferta, id_idioma),
  INDEX idx_perfil_idioma_perfil (id_perfil_oferta),
  FOREIGN KEY (id_perfil_oferta) REFERENCES perfiles_oferta(id_perfil_oferta) ON DELETE CASCADE,
  FOREIGN KEY (id_idioma) REFERENCES idiomas(id) ON DELETE CASCADE
);

-- Tabla preparada para futura vinculación con candidatos reales.
-- No almacena disponibilidad aquí; solo vincula perfil comercial con candidato externo.
CREATE TABLE IF NOT EXISTS perfil_oferta_candidato (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  id_perfil_oferta    INT NOT NULL,
  id_candidato_externo VARCHAR(100) NOT NULL,
  fecha_vinculacion   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activo              BOOLEAN NOT NULL DEFAULT TRUE,
  INDEX idx_poc_perfil (id_perfil_oferta),
  INDEX idx_poc_candidato (id_candidato_externo),
  FOREIGN KEY (id_perfil_oferta) REFERENCES perfiles_oferta(id_perfil_oferta) ON DELETE CASCADE
);
```

### 2.2 Índices Adicionales Recomendados

```sql
-- Índice compuesto para búsquedas frecuentes por rol + seniority
CREATE INDEX idx_perfil_rol_seniority ON perfiles_oferta (tipo_rol, seniority);

-- Índice compuesto para búsquedas por estado + tarifa
CREATE INDEX idx_perfil_estado_tarifa ON perfiles_oferta (estado_publicacion, tarifa_uf_min, tarifa_uf_max);

-- Índice para búsquedas por tipo de contrato
CREATE INDEX idx_perfil_tipo_contrato ON perfiles_oferta (tipo_contrato);
```

---

## 3. API de Ingesta

La API de ingesta es utilizada tanto por el mantenedor administrativo como por procesos externos de integración. Todos los payloads son estrictamente comerciales: **no incluyen campos de disponibilidad ni stock**.

### 3.1 `POST /api/trpc/ingesta.crearPerfil`

Crea un nuevo perfil de oferta en estado borrador.

**Payload de ejemplo:**
```json
{
  "nombrePerfil": "Developer Full Stack Senior",
  "tipoRol": "Developer",
  "seniority": "Sr",
  "descripcionComercial": "Perfil especializado en arquitectura de microservicios y aplicaciones web de alta demanda.",
  "modalidad": "remoto",
  "tipoContrato": "staffing_dedicado",
  "tarifaUfMin": 120,
  "tarifaUfMax": 150,
  "tiempoOnboardingEstandar": 2,
  "industriasObjetivo": "Fintech, Retail, Banca",
  "estadoPublicacion": "borrador",
  "externalId": "DEV-SR-001",
  "skills": [
    { "idSkill": 1, "nivelRequerido": "experto" },
    { "idSkill": 2, "nivelRequerido": "avanzado" }
  ],
  "idiomas": [
    { "idIdioma": 1, "nivelRequerido": "nativo" },
    { "idIdioma": 2, "nivelRequerido": "intermedio" }
  ]
}
```

**Respuesta exitosa:**
```json
{
  "success": true,
  "id": 11,
  "message": "Perfil creado correctamente"
}
```

### 3.2 `PUT /api/trpc/ingesta.actualizarPerfil`

Actualiza un perfil existente. Solo se envían los campos a modificar.

**Payload de ejemplo:**
```json
{
  "id": 11,
  "data": {
    "tarifaUfMin": 130,
    "tarifaUfMax": 155,
    "estadoPublicacion": "activo"
  }
}
```

### 3.3 `POST /api/trpc/ingesta.cambiarEstado`

Cambia el estado de publicación de un perfil.

**Payload de ejemplo:**
```json
{
  "id": 11,
  "estadoPublicacion": "activo"
}
```

**Estados válidos:**

| Estado | Descripción |
|---|---|
| `borrador` | Perfil en construcción, no visible en el portal |
| `activo` | Perfil publicado y visible en el portal autoservicio |
| `oculto` | Perfil temporalmente oculto sin eliminarlo |

### 3.4 `POST /api/trpc/ingesta.batchPerfiles`

Carga masiva de perfiles desde sistemas externos. Requiere `externalId` único por perfil para upsert idempotente.

**Payload de ejemplo:**
```json
{
  "origenIngesta": "erp_rrhh",
  "perfiles": [
    {
      "externalId": "DEV-SR-001",
      "nombrePerfil": "Developer Full Stack Senior",
      "tipoRol": "Developer",
      "seniority": "Sr",
      "modalidad": "remoto",
      "tipoContrato": "staffing_dedicado",
      "tarifaUfMin": 120,
      "tarifaUfMax": 150,
      "tiempoOnboardingEstandar": 2
    },
    {
      "externalId": "DEVOPS-SR-001",
      "nombrePerfil": "Ingeniero DevOps Senior",
      "tipoRol": "Ingeniero DevOps",
      "seniority": "Sr",
      "modalidad": "hibrido",
      "tipoContrato": "proyecto",
      "tarifaUfMin": 140,
      "tarifaUfMax": 150,
      "tiempoOnboardingEstandar": 3
    }
  ]
}
```

---

## 4. API de Consulta Pública

La API pública es consumida por el portal autoservicio. Devuelve únicamente perfiles con `estado_publicacion = activo`. **No expone estado de disponibilidad ni stock**, solo la descripción comercial de la oferta.

### 4.1 `GET /api/trpc/public.listarPerfiles`

Devuelve todos los perfiles activos, con filtros opcionales.

**Parámetros de filtro (todos opcionales):**

| Parámetro | Tipo | Descripción |
|---|---|---|
| `tipoRol` | string | Filtrar por rol (ej: "Developer") |
| `seniority` | string | Filtrar por seniority (ej: "Sr") |
| `modalidad` | string | Filtrar por modalidad (ej: "remoto") |
| `tarifaMin` | number | Tarifa mínima en UF |
| `tarifaMax` | number | Tarifa máxima en UF |

**Respuesta de ejemplo:**
```json
[
  {
    "id": 1,
    "nombrePerfil": "Developer Full Stack Senior",
    "tipoRol": "Developer",
    "seniority": "Sr",
    "modalidad": "remoto",
    "tipoContrato": "staffing_dedicado",
    "tarifaUfMin": "120.00",
    "tarifaUfMax": "150.00",
    "tiempoOnboardingDias": 2,
    "descripcionComercial": "Perfil especializado en arquitectura de microservicios...",
    "industriasObjetivo": "Fintech, Retail, Banca",
    "skills": [
      {
        "skill": { "id": 1, "nombreSkill": "React", "categoria": "frontend" },
        "nivel": "experto"
      }
    ],
    "idiomas": [
      {
        "idioma": { "id": 1, "nombreIdioma": "Español" },
        "nivel": "nativo"
      }
    ]
  }
]
```

> **Nota:** El campo `tiempoOnboardingDias` es una **promesa comercial de SLA** (cuántos días hábiles toma el proceso de onboarding estándar), no un indicador de disponibilidad de personas. El portal lo muestra como "Onboarding en X días hábiles".

### 4.2 `GET /api/trpc/public.getPerfilById`

Devuelve el detalle completo de un perfil activo.

**Parámetro:** `{ "id": 1 }`

**Respuesta:** Mismo formato que el ítem individual de `listarPerfiles`, con todos los campos incluyendo skills e idiomas completos.

---

## 5. Consideraciones y Riesgos de Negocio

El diseño de un catálogo puramente comercial sin disponibilidad tiene ventajas claras en simplicidad y mantenimiento, pero introduce responsabilidades que deben gestionarse fuera del sistema.

### 5.1 Riesgos Identificados

| Riesgo | Descripción | Mitigación Recomendada |
|---|---|---|
| **Sobredemanda no detectada** | Un cliente puede solicitar 10 perfiles Senior de un rol con baja oferta real, sin que el portal lo advierta | Proceso de validación manual en 24h antes de confirmar; comunicación proactiva al cliente |
| **Expectativa de onboarding irreal** | El `tiempoOnboardingEstandar` es una promesa comercial que puede no cumplirse si no hay candidatos disponibles | Agregar texto legal: "sujeto a disponibilidad de candidatos" en el portal y confirmación |
| **Desconexión catálogo-realidad** | El catálogo puede mostrar perfiles que en la práctica no se pueden cubrir en el corto plazo | Proceso periódico de revisión del catálogo con el equipo de RRHH (recomendado: semanal) |
| **Solicitudes sin seguimiento** | Sin integración con CRM, las solicitudes pueden perderse o no responderse en el SLA de 24h | Implementar notificación automática al equipo comercial cuando llega una solicitud nueva |
| **Precios desactualizados** | Las tarifas en UF pueden quedar desactualizadas si no hay proceso de revisión | Definir proceso de revisión de tarifas (recomendado: mensual) y usar `estado_publicacion = oculto` para perfiles con precios vencidos |

### 5.2 Decisiones de Diseño Justificadas

El catálogo sin disponibilidad es la elección correcta para este contexto porque la disponibilidad de consultores IT es dinámica y depende de múltiples factores externos (proyectos activos, vacaciones, renuncias) que no son gestionables en tiempo real desde un portal de autoservicio. Centralizar esta lógica en el sistema de RRHH y mantener el catálogo como una vitrina comercial estable reduce la complejidad técnica y evita inconsistencias entre lo que muestra el portal y la realidad operativa.

### 5.3 Evolución Futura Recomendada

Para una segunda fase del portal, se recomienda implementar la tabla `perfil_oferta_candidato` (ya preparada en el esquema) para vincular perfiles comerciales con candidatos reales del sistema de RRHH. Esto permitiría mostrar un indicador de capacidad aproximada (ej: "Alta disponibilidad", "Disponibilidad limitada") sin exponer datos sensibles de personas, manteniendo la separación entre el catálogo comercial y la gestión operativa de recursos.

---

## 6. Resumen de Endpoints

| Endpoint | Método | Acceso | Descripción |
|---|---|---|---|
| `public.listarPerfiles` | Query | Público | Lista perfiles activos con filtros |
| `public.getPerfilById` | Query | Público | Detalle de un perfil activo |
| `public.listarSkills` | Query | Público | Catálogo de skills disponibles |
| `public.listarIdiomas` | Query | Público | Catálogo de idiomas disponibles |
| `public.enviarSolicitud` | Mutation | Público | Envía solicitud de contratación |
| `ingesta.crearPerfil` | Mutation | Admin | Crea nuevo perfil de oferta |
| `ingesta.actualizarPerfil` | Mutation | Admin | Actualiza perfil existente |
| `ingesta.cambiarEstado` | Mutation | Admin | Cambia estado de publicación |
| `ingesta.batchPerfiles` | Mutation | Admin | Carga masiva de perfiles |
| `ingesta.batchSkills` | Mutation | Admin | Carga masiva de skills |
| `ingesta.batchIdiomas` | Mutation | Admin | Carga masiva de idiomas |
| `admin.listarPerfiles` | Query | Admin | Lista todos los perfiles (todos los estados) |
| `admin.listarSolicitudes` | Query | Admin | Lista solicitudes recibidas |

---

*Documentación generada para el Portal ST Staffing IT Autoservicio — ST Personas, Procesos, Tecnología*
