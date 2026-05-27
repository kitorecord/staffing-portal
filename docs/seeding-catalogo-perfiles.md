# Seeding del Catálogo de Perfiles TI

**Versión:** 1.0 — Febrero 2026  
**Script:** `scripts/seed-full-catalog.mjs`

---

## Objetivo

Garantizar que ninguna combinación válida de filtros disponibles en la UI del catálogo devuelva cero resultados. La solución se implementa mediante población de datos (data seeding), sin modificar la lógica de filtros del backend.

---

## Dimensiones cubiertas

El script genera el **producto cartesiano completo** de las siguientes tres dimensiones:

| Dimensión | Valores | Cantidad |
|---|---|---|
| **Rol** | Developer, Arquitecto, Ingeniero de Software, Ingeniero DevOps, AI Developer, Data Scientist, Analista | 7 |
| **Seniority** | Jr, Semi Sr, Sr, Lead | 4 |
| **Modalidad** | remoto, hibrido, presencial | 3 |

**Total de combinaciones:** 7 × 4 × 3 = **84 perfiles de cobertura**

Sumados a los 10 perfiles originales del catálogo, la BD queda con **94 perfiles activos** en total.

---

## Cómo se construyen los perfiles

Cada perfil generado por el script sigue estas reglas de construcción:

**Nombre:** `{Rol} {Seniority} – {Modalidad capitalizada}`  
Ejemplo: `Developer Semi Sr – Remoto`

**Tarifa UF:** Definida por tabla `TARIFAS[rol][seniority]`, con rangos que escalan según seniority (Jr = tarifas más bajas, Lead = tarifas máximas). Todos los rangos están dentro del rango comercial de 90–150 UF.

**Skills:** Cada rol tiene 4 skills principales asignados desde la tabla `skills` de la BD, seleccionados por relevancia técnica (por ejemplo, Developer recibe React, TypeScript, Node.js y Jest).

**Idiomas:** Todos los perfiles incluyen Español (nativo) e Inglés (intermedio) por defecto.

**Tiempo de onboarding:** Definido por seniority: Jr = 5 días hábiles, Semi Sr = 3, Sr = 2, Lead = 2.

**Identificador único:** Cada perfil tiene un `external_id` con formato `SEED-{ROL}-{SENIORITY}-{MODALIDAD}` (en mayúsculas con guiones bajos). Este identificador hace el script **idempotente**: al ejecutarlo nuevamente, las combinaciones ya existentes se omiten automáticamente.

---

## Cómo ejecutar el seeding

```bash
# Desde la raíz del proyecto
node scripts/seed-full-catalog.mjs
```

El script imprime un resumen al finalizar:

```
📋 Resumen del seeding:
   Combinaciones totales: 84
   Perfiles creados:      84
   Omitidos (ya existían): 0
   Errores:               0
   Total activos en BD:   94
✅ Cobertura completa: todas las 84 combinaciones tienen al menos 1 perfil activo.
```

---

## Cómo mantener el seeding cuando se agregan nuevos filtros

Cuando el equipo agregue un nuevo valor a cualquiera de las tres dimensiones, el procedimiento es:

**Paso 1.** Abrir `scripts/seed-full-catalog.mjs` y agregar el nuevo valor al array correspondiente:

```js
// Para un nuevo rol:
const ROLES = [..., 'Nuevo Rol'];

// Para un nuevo seniority:
const SENIORITIES = [..., 'Principal'];

// Para una nueva modalidad:
const MODALIDADES = [..., 'internacional'];
```

**Paso 2.** Agregar la configuración de tarifas para el nuevo valor en el objeto `TARIFAS` (si es un nuevo rol o seniority).

**Paso 3.** Agregar los skills principales del nuevo rol en `SKILLS_POR_ROL` (si es un nuevo rol).

**Paso 4.** Ejecutar el script nuevamente. Solo se crearán los perfiles nuevos; los existentes se omiten por el `external_id`.

**Paso 5.** Verificar que el script confirme cobertura completa al finalizar.

---

## Restricciones y buenas prácticas aplicadas

El script fue diseñado con las siguientes restricciones en mente. Primero, no modifica la lógica de filtros del backend (AND entre dimensiones); la solución es puramente de datos. Segundo, evita duplicados mediante `external_id` único por combinación y verificación previa antes de insertar. Tercero, es reproducible y ejecutable en cualquier entorno con acceso a la BD (desarrollo, staging, demo). Cuarto, los datos son coherentes: nombres descriptivos, tarifas dentro del rango comercial, skills relevantes por rol.

---

## Verificación post-seeding

Después de ejecutar el script, se puede verificar la cobertura con la siguiente consulta SQL:

```sql
-- Verificar que todas las combinaciones tienen al menos 1 perfil activo
SELECT tipo_rol, seniority, modalidad, COUNT(*) as total
FROM perfiles_oferta
WHERE estado_publicacion = 'activo'
GROUP BY tipo_rol, seniority, modalidad
ORDER BY tipo_rol, seniority, modalidad;
```

El resultado debe mostrar exactamente 84 filas (o más si hay combinaciones con múltiples perfiles), sin ninguna combinación faltante.
