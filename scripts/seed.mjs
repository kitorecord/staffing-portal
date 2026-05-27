/**
 * Seed script para poblar la base de datos con datos de prueba
 * Ejecutar: node scripts/seed.mjs
 */
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL no está definida");
  process.exit(1);
}

const connection = await mysql.createConnection(DATABASE_URL);
const db = drizzle(connection);

// ─── SKILLS ───────────────────────────────────────────────────────────────────
const skillsData = [
  // Backend
  { nombreSkill: "Node.js", categoria: "backend" },
  { nombreSkill: "Python", categoria: "backend" },
  { nombreSkill: "Java", categoria: "backend" },
  { nombreSkill: "Go", categoria: "backend" },
  { nombreSkill: "C#", categoria: "backend" },
  { nombreSkill: "FastAPI", categoria: "backend" },
  { nombreSkill: "Spring Boot", categoria: "backend" },
  // Frontend
  { nombreSkill: "React", categoria: "frontend" },
  { nombreSkill: "TypeScript", categoria: "frontend" },
  { nombreSkill: "Vue.js", categoria: "frontend" },
  { nombreSkill: "Angular", categoria: "frontend" },
  { nombreSkill: "Next.js", categoria: "frontend" },
  // Data
  { nombreSkill: "SQL", categoria: "data" },
  { nombreSkill: "Spark", categoria: "data" },
  { nombreSkill: "Airflow", categoria: "data" },
  { nombreSkill: "dbt", categoria: "data" },
  { nombreSkill: "Tableau", categoria: "data" },
  { nombreSkill: "Power BI", categoria: "data" },
  // Cloud
  { nombreSkill: "AWS", categoria: "cloud" },
  { nombreSkill: "GCP", categoria: "cloud" },
  { nombreSkill: "Azure", categoria: "cloud" },
  // DevOps
  { nombreSkill: "Kubernetes", categoria: "devops" },
  { nombreSkill: "Docker", categoria: "devops" },
  { nombreSkill: "Terraform", categoria: "devops" },
  { nombreSkill: "GitLab CI/CD", categoria: "devops" },
  { nombreSkill: "GitHub Actions", categoria: "devops" },
  // IA
  { nombreSkill: "TensorFlow", categoria: "ia" },
  { nombreSkill: "PyTorch", categoria: "ia" },
  { nombreSkill: "Scikit-learn", categoria: "ia" },
  { nombreSkill: "LLMs", categoria: "ia" },
  { nombreSkill: "LangChain", categoria: "ia" },
  // QA
  { nombreSkill: "Selenium", categoria: "qa" },
  { nombreSkill: "Cypress", categoria: "qa" },
  { nombreSkill: "Jest", categoria: "qa" },
  // Gestión
  { nombreSkill: "Scrum", categoria: "gestion" },
  { nombreSkill: "Jira", categoria: "gestion" },
  { nombreSkill: "Confluence", categoria: "gestion" },
];

// ─── IDIOMAS ──────────────────────────────────────────────────────────────────
const idiomasData = [
  { nombreIdioma: "Español", codigoIso: "es" },
  { nombreIdioma: "Inglés", codigoIso: "en" },
  { nombreIdioma: "Portugués", codigoIso: "pt" },
];

// ─── INSERTAR SKILLS ──────────────────────────────────────────────────────────
console.log("Insertando skills...");
const skillIds = {};
for (const skill of skillsData) {
  try {
    const [existing] = await connection.execute(
      "SELECT id FROM skills WHERE nombre_skill = ?",
      [skill.nombreSkill]
    );
    if (existing.length > 0) {
      skillIds[skill.nombreSkill] = existing[0].id;
      console.log(`  Skill ya existe: ${skill.nombreSkill} (id: ${existing[0].id})`);
    } else {
      const [result] = await connection.execute(
        "INSERT INTO skills (nombre_skill, categoria) VALUES (?, ?)",
        [skill.nombreSkill, skill.categoria]
      );
      skillIds[skill.nombreSkill] = result.insertId;
      console.log(`  Skill creado: ${skill.nombreSkill} (id: ${result.insertId})`);
    }
  } catch (err) {
    console.error(`  Error con skill ${skill.nombreSkill}:`, err.message);
  }
}

// ─── INSERTAR IDIOMAS ─────────────────────────────────────────────────────────
console.log("\nInsertando idiomas...");
const idiomaIds = {};
for (const idioma of idiomasData) {
  try {
    const [existing] = await connection.execute(
      "SELECT id FROM idiomas WHERE nombre_idioma = ?",
      [idioma.nombreIdioma]
    );
    if (existing.length > 0) {
      idiomaIds[idioma.nombreIdioma] = existing[0].id;
      console.log(`  Idioma ya existe: ${idioma.nombreIdioma} (id: ${existing[0].id})`);
    } else {
      const [result] = await connection.execute(
        "INSERT INTO idiomas (nombre_idioma, codigo_iso) VALUES (?, ?)",
        [idioma.nombreIdioma, idioma.codigoIso]
      );
      idiomaIds[idioma.nombreIdioma] = result.insertId;
      console.log(`  Idioma creado: ${idioma.nombreIdioma} (id: ${result.insertId})`);
    }
  } catch (err) {
    console.error(`  Error con idioma ${idioma.nombreIdioma}:`, err.message);
  }
}

// ─── PERFILES DE OFERTA ───────────────────────────────────────────────────────
const perfilesData = [
  {
    nombrePerfil: "Developer Full Stack Sr",
    tipoRol: "Developer",
    seniority: "Sr",
    descripcionComercial: "Especialista en desarrollo web full stack con dominio de React y Node.js. Experiencia en proyectos de banca digital y e-commerce.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 110,
    tarifaUfMax: 130,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "fintech, retail, e-commerce",
    estadoPublicacion: "activo",
    externalId: "DEV-FS-SR-001",
    skills: ["React", "Node.js", "TypeScript", "AWS"],
    idiomas: ["Español", "Inglés"],
  },
  {
    nombrePerfil: "Developer Full Stack Jr",
    tipoRol: "Developer",
    seniority: "Jr",
    descripcionComercial: "Desarrollador full stack en etapa de crecimiento, con bases sólidas en React y Python. Ideal para equipos que buscan incorporar talento joven.",
    modalidad: "hibrido",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 90,
    tarifaUfMax: 105,
    tiempoOnboardingDias: 3,
    industriasObjetivo: "startups, retail",
    estadoPublicacion: "activo",
    externalId: "DEV-FS-JR-001",
    skills: ["React", "Python", "TypeScript"],
    idiomas: ["Español"],
  },
  {
    nombrePerfil: "Arquitecto de Software Sr",
    tipoRol: "Arquitecto",
    seniority: "Sr",
    descripcionComercial: "Arquitecto con amplia experiencia en diseño de sistemas distribuidos y microservicios. Liderazgo técnico en proyectos de transformación digital.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 130,
    tarifaUfMax: 150,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "fintech, banca, manufactura",
    estadoPublicacion: "activo",
    externalId: "ARQ-SR-001",
    skills: ["AWS", "Kubernetes", "Java", "Spring Boot"],
    idiomas: ["Español", "Inglés"],
  },
  {
    nombrePerfil: "Ingeniero de Software Sr",
    tipoRol: "Ingeniero de Software",
    seniority: "Sr",
    descripcionComercial: "Ingeniero de software con experiencia en desarrollo de plataformas de alto tráfico y optimización de rendimiento.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 115,
    tarifaUfMax: 135,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "e-commerce, logística, fintech",
    estadoPublicacion: "activo",
    externalId: "ING-SW-SR-001",
    skills: ["Python", "Go", "AWS", "Docker"],
    idiomas: ["Español", "Inglés"],
  },
  {
    nombrePerfil: "Ingeniero de Software Jr",
    tipoRol: "Ingeniero de Software",
    seniority: "Jr",
    descripcionComercial: "Ingeniero en etapa inicial con bases sólidas en Python y SQL. Perfil orientado a backend y APIs REST.",
    modalidad: "presencial",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 90,
    tarifaUfMax: 100,
    tiempoOnboardingDias: 3,
    industriasObjetivo: "retail, manufactura",
    estadoPublicacion: "activo",
    externalId: "ING-SW-JR-001",
    skills: ["Python", "SQL", "Docker"],
    idiomas: ["Español"],
  },
  {
    nombrePerfil: "Ingeniero DevOps Sr",
    tipoRol: "Ingeniero DevOps",
    seniority: "Sr",
    descripcionComercial: "Especialista en infraestructura cloud y automatización de pipelines CI/CD. Experiencia en migración a Kubernetes y gestión de clusters.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 140,
    tarifaUfMax: 150,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "fintech, telecomunicaciones, retail",
    estadoPublicacion: "activo",
    externalId: "ING-DEVOPS-SR-001",
    skills: ["Kubernetes", "Docker", "AWS", "Terraform", "GitLab CI/CD"],
    idiomas: ["Español", "Inglés"],
  },
  {
    nombrePerfil: "AI Developer Sr",
    tipoRol: "AI Developer",
    seniority: "Sr",
    descripcionComercial: "Especialista en desarrollo de soluciones de inteligencia artificial y machine learning. Experiencia en LLMs, sistemas de recomendación y NLP.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 140,
    tarifaUfMax: 150,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "fintech, retail, salud",
    estadoPublicacion: "activo",
    externalId: "AI-DEV-SR-001",
    skills: ["Python", "TensorFlow", "PyTorch", "LLMs", "LangChain"],
    idiomas: ["Español", "Inglés"],
  },
  {
    nombrePerfil: "Data Scientist Sr",
    tipoRol: "Data Scientist",
    seniority: "Sr",
    descripcionComercial: "Científico de datos con experiencia en modelado predictivo, análisis estadístico y visualización de datos. Proyectos en banca y retail.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 130,
    tarifaUfMax: 145,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "banca, retail, seguros",
    estadoPublicacion: "activo",
    externalId: "DS-SR-001",
    skills: ["Python", "SQL", "Spark", "Scikit-learn", "Tableau"],
    idiomas: ["Español", "Inglés"],
  },
  {
    nombrePerfil: "Analista Funcional Sr",
    tipoRol: "Analista",
    seniority: "Sr",
    descripcionComercial: "Analista funcional con experiencia en levantamiento de requerimientos, documentación UML y gestión de stakeholders en proyectos de transformación.",
    modalidad: "hibrido",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 95,
    tarifaUfMax: 115,
    tiempoOnboardingDias: 2,
    industriasObjetivo: "banca, seguros, gobierno",
    estadoPublicacion: "activo",
    externalId: "ANL-FUNC-SR-001",
    skills: ["Jira", "Confluence", "Scrum"],
    idiomas: ["Español"],
  },
  {
    nombrePerfil: "Analista QA Jr",
    tipoRol: "Analista",
    seniority: "Jr",
    descripcionComercial: "Analista QA con conocimientos en pruebas funcionales, automatización básica y metodologías ágiles. Orientado a proyectos de software web.",
    modalidad: "remoto",
    tipoContrato: "staffing_dedicado",
    tarifaUfMin: 90,
    tarifaUfMax: 105,
    tiempoOnboardingDias: 3,
    industriasObjetivo: "retail, e-commerce, startups",
    estadoPublicacion: "activo",
    externalId: "ANL-QA-JR-001",
    skills: ["Selenium", "Cypress", "Jest", "Jira"],
    idiomas: ["Español"],
  },
];

// ─── INSERTAR PERFILES ────────────────────────────────────────────────────────
console.log("\nInsertando perfiles de oferta...");
for (const perfil of perfilesData) {
  try {
    // Check if exists by externalId
    const [existing] = await connection.execute(
      "SELECT id FROM perfiles_oferta WHERE external_id = ?",
      [perfil.externalId]
    );

    let perfilId;
    if (existing.length > 0) {
      perfilId = existing[0].id;
      console.log(`  Perfil ya existe: ${perfil.nombrePerfil} (id: ${perfilId})`);
    } else {
      const [result] = await connection.execute(
        `INSERT INTO perfiles_oferta 
          (nombre_perfil, tipo_rol, seniority, descripcion_comercial, modalidad, tipo_contrato,
           tarifa_uf_min, tarifa_uf_max, tiempo_onboarding_dias, industrias_objetivo,
           estado_publicacion, external_id, origen_ingesta)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          perfil.nombrePerfil,
          perfil.tipoRol,
          perfil.seniority,
          perfil.descripcionComercial,
          perfil.modalidad,
          perfil.tipoContrato,
          perfil.tarifaUfMin,
          perfil.tarifaUfMax,
          perfil.tiempoOnboardingDias,
          perfil.industriasObjetivo,
          perfil.estadoPublicacion,
          perfil.externalId,
          "seed_script",
        ]
      );
      perfilId = result.insertId;
      console.log(`  Perfil creado: ${perfil.nombrePerfil} (id: ${perfilId})`);
    }

    // Insert skills
    for (const skillName of perfil.skills) {
      const skillId = skillIds[skillName];
      if (!skillId) {
        console.warn(`    Skill no encontrado: ${skillName}`);
        continue;
      }
      const [existingSkill] = await connection.execute(
        "SELECT id FROM perfil_oferta_skill WHERE id_perfil_oferta = ? AND id_skill = ?",
        [perfilId, skillId]
      );
      if (!existingSkill.length) {
        await connection.execute(
          "INSERT INTO perfil_oferta_skill (id_perfil_oferta, id_skill, nivel_requerido) VALUES (?, ?, ?)",
          [perfilId, skillId, "avanzado"]
        );
      }
    }

    // Insert idiomas
    for (const idiomaName of perfil.idiomas) {
      const idiomaId = idiomaIds[idiomaName];
      if (!idiomaId) {
        console.warn(`    Idioma no encontrado: ${idiomaName}`);
        continue;
      }
      const [existingIdioma] = await connection.execute(
        "SELECT id FROM perfil_oferta_idioma WHERE id_perfil_oferta = ? AND id_idioma = ?",
        [perfilId, idiomaId]
      );
      if (!existingIdioma.length) {
        await connection.execute(
          "INSERT INTO perfil_oferta_idioma (id_perfil_oferta, id_idioma, nivel_requerido) VALUES (?, ?, ?)",
          [perfilId, idiomaId, "avanzado"]
        );
      }
    }
  } catch (err) {
    console.error(`  Error con perfil ${perfil.nombrePerfil}:`, err.message);
  }
}

console.log("\n✅ Seed completado exitosamente!");
await connection.end();
