import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: '/home/ubuntu/st_bodyshopping_portal/.env' });

const conn = await mysql.createConnection(process.env.DATABASE_URL);

// Perfil 1: Developer Full Stack Sr -> React(8), Node.js(1), TypeScript(9), AWS(19)
// Perfil 2: Developer Full Stack Jr -> React(8), Python(2), TypeScript(9)
// Perfil 3: Arquitecto Sr -> AWS(19), Kubernetes(22), Java(3), Spring Boot(7)
// Perfil 4: Ingeniero SW Sr -> Python(2), Go(4), AWS(19), Docker(23)
// Perfil 5: Ingeniero SW Jr -> Python(2), SQL(13), Docker(23)
// Perfil 6: Ingeniero DevOps Sr -> Kubernetes(22), Docker(23), AWS(19), Terraform(24), GitLab CI/CD(25)
// Perfil 7: AI Developer Sr -> Python(2), TensorFlow(27), PyTorch(28), LLMs(30), LangChain(31)
// Perfil 8: Data Scientist Sr -> Python(2), SQL(13), Spark(14), Scikit-learn(29), Tableau(17)
// Perfil 9: Analista Funcional Sr -> Jira(36), Confluence(37), Scrum(35)
// Perfil 10: Analista QA Jr -> Selenium(32), Cypress(33), Jest(34), Jira(36)

const skillRelations = [
  [1, 8, 'avanzado'], [1, 1, 'avanzado'], [1, 9, 'avanzado'], [1, 19, 'avanzado'],
  [2, 8, 'medio'], [2, 2, 'medio'], [2, 9, 'medio'],
  [3, 19, 'experto'], [3, 22, 'avanzado'], [3, 3, 'avanzado'], [3, 7, 'avanzado'],
  [4, 2, 'avanzado'], [4, 4, 'avanzado'], [4, 19, 'avanzado'], [4, 23, 'avanzado'],
  [5, 2, 'medio'], [5, 13, 'medio'], [5, 23, 'basico'],
  [6, 22, 'experto'], [6, 23, 'experto'], [6, 19, 'avanzado'], [6, 24, 'avanzado'], [6, 25, 'avanzado'],
  [7, 2, 'experto'], [7, 27, 'avanzado'], [7, 28, 'avanzado'], [7, 30, 'avanzado'], [7, 31, 'avanzado'],
  [8, 2, 'avanzado'], [8, 13, 'avanzado'], [8, 14, 'avanzado'], [8, 29, 'avanzado'], [8, 17, 'avanzado'],
  [9, 36, 'avanzado'], [9, 37, 'avanzado'], [9, 35, 'avanzado'],
  [10, 32, 'medio'], [10, 33, 'medio'], [10, 34, 'medio'], [10, 36, 'basico'],
];

const idiomaRelations = [
  [1, 1, 'nativo'], [1, 2, 'avanzado'],
  [2, 1, 'nativo'],
  [3, 1, 'nativo'], [3, 2, 'avanzado'],
  [4, 1, 'nativo'], [4, 2, 'avanzado'],
  [5, 1, 'nativo'],
  [6, 1, 'nativo'], [6, 2, 'avanzado'],
  [7, 1, 'nativo'], [7, 2, 'avanzado'],
  [8, 1, 'nativo'], [8, 2, 'avanzado'],
  [9, 1, 'nativo'],
  [10, 1, 'nativo'],
];

for (const [pid, sid, nivel] of skillRelations) {
  try {
    await conn.execute(
      'INSERT IGNORE INTO perfil_oferta_skill (id_perfil_oferta, id_skill, nivel_requerido) VALUES (?, ?, ?)',
      [pid, sid, nivel]
    );
  } catch(e) { console.error('skill error', pid, sid, e.message); }
}

for (const [pid, iid, nivel] of idiomaRelations) {
  try {
    await conn.execute(
      'INSERT IGNORE INTO perfil_oferta_idioma (id_perfil_oferta, id_idioma, nivel_requerido_idioma) VALUES (?, ?, ?)',
      [pid, iid, nivel]
    );
  } catch(e) { console.error('idioma error', pid, iid, e.message); }
}

console.log('Skills e idiomas insertados correctamente!');
await conn.end();
