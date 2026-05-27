/**
 * seed-full-catalog.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Genera perfiles de oferta que cubren el producto cartesiano completo de los
 * filtros del catálogo: rol × seniority × modalidad (7 × 4 × 3 = 84 combos).
 *
 * Garantía: ninguna combinación de filtros disponibles en la UI devuelve 0 resultados.
 *
 * Uso:
 *   node scripts/seed-full-catalog.mjs
 *
 * Para regenerar (si se agregan nuevos valores de filtro):
 *   1. Agregar el nuevo valor a las arrays ROLES, SENIORITIES o MODALIDADES.
 *   2. Ejecutar nuevamente: node scripts/seed-full-catalog.mjs
 *   El script es idempotente: usa external_id único por combinación y hace UPSERT.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

// ─── Dimensiones de filtros (deben coincidir exactamente con los valores de la UI) ───
const ROLES = [
  'Developer',
  'Arquitecto',
  'Ingeniero de Software',
  'Ingeniero DevOps',
  'AI Developer',
  'Data Scientist',
  'Analista',
];

const SENIORITIES = ['Jr', 'Semi Sr', 'Sr', 'Lead'];

const MODALIDADES = ['remoto', 'hibrido', 'presencial'];

// ─── Tarifas por rol y seniority (UF/mes) ───
const TARIFAS = {
  'Developer':            { Jr: [90, 105], 'Semi Sr': [100, 120], Sr: [115, 135], Lead: [130, 150] },
  'Arquitecto':           { Jr: [100, 115], 'Semi Sr': [110, 130], Sr: [125, 145], Lead: [135, 150] },
  'Ingeniero de Software':{ Jr: [90, 105], 'Semi Sr': [100, 120], Sr: [115, 135], Lead: [125, 145] },
  'Ingeniero DevOps':     { Jr: [95, 110], 'Semi Sr': [105, 125], Sr: [120, 140], Lead: [130, 150] },
  'AI Developer':         { Jr: [100, 115], 'Semi Sr': [110, 130], Sr: [125, 145], Lead: [135, 150] },
  'Data Scientist':       { Jr: [95, 110], 'Semi Sr': [105, 125], Sr: [120, 140], Lead: [130, 150] },
  'Analista':             { Jr: [90, 105], 'Semi Sr': [100, 115], Sr: [110, 130], Lead: [120, 140] },
};

// ─── Skills principales por rol (ids de la tabla skills) ───
const SKILLS_POR_ROL = {
  'Developer':            [[8, 'avanzado'], [9, 'avanzado'], [1, 'medio'], [34, 'medio']],   // React, TS, Node, Jest
  'Arquitecto':           [[19, 'avanzado'], [22, 'avanzado'], [9, 'medio'], [35, 'medio']],  // AWS, K8s, TS, Scrum
  'Ingeniero de Software':[[1, 'avanzado'], [9, 'avanzado'], [13, 'medio'], [35, 'medio']],  // Node, TS, SQL, Scrum
  'Ingeniero DevOps':     [[22, 'experto'], [23, 'experto'], [24, 'avanzado'], [19, 'avanzado']], // K8s, Docker, TF, AWS
  'AI Developer':         [[27, 'experto'], [28, 'avanzado'], [30, 'avanzado'], [2, 'avanzado']], // TF, PyTorch, LLMs, Python
  'Data Scientist':       [[2, 'experto'], [13, 'avanzado'], [14, 'avanzado'], [29, 'avanzado']], // Python, SQL, Spark, Sklearn
  'Analista':             [[35, 'avanzado'], [36, 'avanzado'], [37, 'avanzado'], [13, 'medio']],  // Scrum, Jira, Confluence, SQL
};

// ─── Idiomas por defecto (todos los perfiles tienen Español + Inglés) ───
const IDIOMAS_DEFAULT = [
  [1, 'nativo'],    // Español
  [2, 'intermedio'], // Inglés
];

// ─── Descripciones comerciales por rol ───
const DESC_POR_ROL = {
  'Developer': 'Especialista en desarrollo de software con sólida experiencia en arquitectura de aplicaciones web y APIs. Orientado a calidad de código, testing y entrega continua.',
  'Arquitecto': 'Arquitecto de soluciones con experiencia en diseño de sistemas distribuidos, microservicios y cloud. Lidera decisiones técnicas y acompaña equipos de desarrollo.',
  'Ingeniero de Software': 'Ingeniero de software con dominio de ciclo completo de desarrollo, desde diseño hasta despliegue. Experiencia en sistemas de alta disponibilidad y escalabilidad.',
  'Ingeniero DevOps': 'Especialista en infraestructura como código, CI/CD y orquestación de contenedores. Experiencia en migración a cloud y automatización de pipelines.',
  'AI Developer': 'Desarrollador de soluciones de inteligencia artificial con experiencia en modelos de lenguaje, visión computacional y sistemas de recomendación.',
  'Data Scientist': 'Científico de datos con experiencia en análisis exploratorio, modelado predictivo y visualización. Dominio de herramientas de big data y ML en producción.',
  'Analista': 'Analista con experiencia en levantamiento de requerimientos, análisis de procesos de negocio y aseguramiento de calidad. Facilita la comunicación entre negocio y tecnología.',
};

// ─── Industrias por rol ───
const INDUSTRIAS_POR_ROL = {
  'Developer': 'Fintech, Retail, Banca, E-commerce',
  'Arquitecto': 'Banca, Seguros, Telecomunicaciones, Gobierno',
  'Ingeniero de Software': 'Fintech, Salud, Manufactura, Retail',
  'Ingeniero DevOps': 'Banca, Telecomunicaciones, SaaS, E-commerce',
  'AI Developer': 'Retail, Salud, Fintech, Manufactura',
  'Data Scientist': 'Retail, Banca, Salud, Telecomunicaciones',
  'Analista': 'Banca, Gobierno, Seguros, Retail',
};

// ─── Tiempo de onboarding por seniority (días hábiles) ───
const ONBOARDING_POR_SENIORITY = {
  Jr: 5,
  'Semi Sr': 3,
  Sr: 2,
  Lead: 2,
};

// ─── Función principal ───
async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  console.log('✅ Conectado a la base de datos\n');

  // Obtener combinaciones ya existentes para evitar duplicados innecesarios
  const [existentes] = await conn.query(
    'SELECT external_id FROM perfiles_oferta WHERE external_id IS NOT NULL'
  );
  const existentesSet = new Set(existentes.map(r => r.external_id));

  let creados = 0;
  let omitidos = 0;
  let errores = 0;

  const totalCombos = ROLES.length * SENIORITIES.length * MODALIDADES.length;
  console.log(`📊 Dimensiones: ${ROLES.length} roles × ${SENIORITIES.length} seniorities × ${MODALIDADES.length} modalidades = ${totalCombos} combinaciones\n`);

  for (const rol of ROLES) {
    for (const seniority of SENIORITIES) {
      for (const modalidad of MODALIDADES) {
        // external_id único y estable por combinación (slug)
        const externalId = `SEED-${rol.replace(/\s+/g, '_').toUpperCase()}-${seniority.replace(/\s+/g, '_').toUpperCase()}-${modalidad.toUpperCase()}`;

        if (existentesSet.has(externalId)) {
          omitidos++;
          continue;
        }

        const [tarifaMin, tarifaMax] = TARIFAS[rol][seniority];
        const nombrePerfil = `${rol} ${seniority} – ${modalidad.charAt(0).toUpperCase() + modalidad.slice(1)}`;
        const descripcion = DESC_POR_ROL[rol];
        const industrias = INDUSTRIAS_POR_ROL[rol];
        const onboarding = ONBOARDING_POR_SENIORITY[seniority];

        try {
          // Insertar perfil
          const [result] = await conn.execute(
            `INSERT INTO perfiles_oferta
              (nombre_perfil, tipo_rol, seniority, descripcion_comercial, modalidad,
               tipo_contrato, tarifa_uf_min, tarifa_uf_max, tiempo_onboarding_dias,
               industrias_objetivo, estado_publicacion, external_id, origen_ingesta,
               usuario_modificacion)
             VALUES (?, ?, ?, ?, ?, 'staffing_dedicado', ?, ?, ?, ?, 'activo', ?, 'seed_script', 'seed_script')`,
            [nombrePerfil, rol, seniority, descripcion, modalidad,
             tarifaMin, tarifaMax, onboarding, industrias, externalId]
          );

          const perfilId = result.insertId;

          // Asignar skills
          const skills = SKILLS_POR_ROL[rol] ?? [[8, 'medio'], [9, 'medio']];
          for (const [skillId, nivel] of skills) {
            await conn.execute(
              `INSERT IGNORE INTO perfil_oferta_skill (id_perfil_oferta, id_skill, nivel_requerido) VALUES (?, ?, ?)`,
              [perfilId, skillId, nivel]
            );
          }

          // Asignar idiomas
          for (const [idiomaId, nivel] of IDIOMAS_DEFAULT) {
            await conn.execute(
              `INSERT IGNORE INTO perfil_oferta_idioma (id_perfil_oferta, id_idioma, nivel_requerido_idioma) VALUES (?, ?, ?)`,
              [perfilId, idiomaId, nivel]
            );
          }

          creados++;
          process.stdout.write(`  ✓ ${nombrePerfil}\n`);
        } catch (err) {
          errores++;
          console.error(`  ✗ Error en ${externalId}: ${err.message}`);
        }
      }
    }
  }

  console.log(`\n${'─'.repeat(60)}`);
  console.log(`📋 Resumen del seeding:`);
  console.log(`   Combinaciones totales: ${totalCombos}`);
  console.log(`   Perfiles creados:      ${creados}`);
  console.log(`   Omitidos (ya existían): ${omitidos}`);
  console.log(`   Errores:               ${errores}`);

  // Verificación final
  const [activos] = await conn.query(
    'SELECT COUNT(*) as total FROM perfiles_oferta WHERE estado_publicacion = "activo"'
  );
  console.log(`   Total activos en BD:   ${activos[0].total}`);

  // Verificar cobertura: ¿hay alguna combinación sin resultados?
  let sinCobertura = 0;
  for (const rol of ROLES) {
    for (const seniority of SENIORITIES) {
      for (const modalidad of MODALIDADES) {
        const [rows] = await conn.query(
          `SELECT COUNT(*) as cnt FROM perfiles_oferta
           WHERE tipo_rol = ? AND seniority = ? AND modalidad = ? AND estado_publicacion = 'activo'`,
          [rol, seniority, modalidad]
        );
        if (rows[0].cnt === 0) {
          console.log(`  ⚠️  Sin cobertura: ${rol} | ${seniority} | ${modalidad}`);
          sinCobertura++;
        }
      }
    }
  }

  if (sinCobertura === 0) {
    console.log(`\n✅ Cobertura completa: todas las ${totalCombos} combinaciones tienen al menos 1 perfil activo.`);
  } else {
    console.log(`\n⚠️  ${sinCobertura} combinaciones sin cobertura.`);
  }

  await conn.end();
}

main().catch(err => {
  console.error('Error fatal:', err.message);
  process.exit(1);
});
