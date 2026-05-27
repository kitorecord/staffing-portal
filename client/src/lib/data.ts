/**
 * ST Bodyshopping Portal - Datos de Perfiles IT
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 */

export interface Profile {
  id: string | number;
  name?: string;
  role: string;
  seniority: string;
  mode: string;
  skills: string[];
  tariffMin: number;
  tariffMax: number;
  availability: string;
  description?: string;
}

export interface CartItem {
  profileId: string | number;
  profile: Profile;
  quantity: number;
  durationMonths: number;
}

export const profiles: Profile[] = [
  {
    id: 'dev-001',
    name: 'Carlos Mendoza',
    role: 'Developer',
    seniority: 'Sr',
    mode: 'Remoto',
    skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'],
    tariffMin: 120,
    tariffMax: 150,
    availability: 'Disponible en 2 semanas',
    description: 'Desarrollador full-stack con 8+ años de experiencia en aplicaciones web escalables. Especialista en arquitectura de microservicios y optimización de rendimiento.',
  },
  {
    id: 'dev-002',
    name: 'María García',
    role: 'Developer',
    seniority: 'Jr',
    mode: 'Remoto',
    skills: ['Vue.js', 'JavaScript', 'CSS', 'Firebase'],
    tariffMin: 90,
    tariffMax: 110,
    availability: 'Disponible inmediatamente',
    description: 'Desarrolladora frontend con 2 años de experiencia. Experta en interfaces responsivas y experiencia de usuario. Rápido aprendizaje en nuevas tecnologías.',
  },
  {
    id: 'arch-001',
    name: 'Roberto Silva',
    role: 'Arquitecto',
    seniority: 'Sr',
    mode: 'Presencial',
    skills: ['Arquitectura Cloud', 'AWS', 'Docker', 'Kubernetes'],
    tariffMin: 130,
    tariffMax: 150,
    availability: 'Disponible en 3 semanas',
    description: 'Arquitecto de software con 10+ años de experiencia. Especialista en diseño de sistemas distribuidos y migraciones a cloud. Certificado AWS Solutions Architect.',
  },
  {
    id: 'arch-002',
    name: 'Alejandra Flores',
    role: 'Arquitecto',
    seniority: 'Jr',
    mode: 'Remoto',
    skills: ['Diseño de APIs', 'Clean Code', 'Patrones de Diseño', 'Java'],
    tariffMin: 100,
    tariffMax: 120,
    availability: 'Disponible en 1 semana',
    description: 'Arquitecta junior con 3 años de experiencia en diseño de APIs REST y arquitectura hexagonal. Apasionada por código limpio y buenas prácticas.',
  },
  {
    id: 'eng-001',
    name: 'Diego Rodríguez',
    role: 'Ingeniero de Software',
    seniority: 'Sr',
    mode: 'Remoto',
    skills: ['DevOps', 'CI/CD', 'Terraform', 'Prometheus'],
    tariffMin: 125,
    tariffMax: 150,
    availability: 'Disponible en 2 semanas',
    description: 'Ingeniero DevOps con 7+ años de experiencia. Experto en automatización de infraestructura, pipelines CI/CD y monitoreo de sistemas en producción.',
  },
  {
    id: 'eng-002',
    name: 'Sofía Martínez',
    role: 'Ingeniero de Software',
    seniority: 'Jr',
    mode: 'Presencial',
    skills: ['Python', 'Pandas', 'SQL', 'Tableau'],
    tariffMin: 95,
    tariffMax: 115,
    availability: 'Disponible inmediatamente',
    description: 'Ingeniera de datos junior con 2 años de experiencia. Especialista en ETL, análisis de datos y visualización. Experiencia con grandes volúmenes de datos.',
  },
  {
    id: 'analyst-001',
    name: 'Javier López',
    role: 'Analista',
    seniority: 'Sr',
    mode: 'Presencial',
    skills: ['Análisis de Negocio', 'JIRA', 'Requisitos', 'Agile'],
    tariffMin: 110,
    tariffMax: 135,
    availability: 'Disponible en 1 semana',
    description: 'Analista funcional senior con 9 años de experiencia. Experto en recopilación de requisitos, gestión de stakeholders y metodologías ágiles.',
  },
  {
    id: 'analyst-002',
    name: 'Valentina Pérez',
    role: 'Analista',
    seniority: 'Jr',
    mode: 'Remoto',
    skills: ['QA Testing', 'Selenium', 'Test Cases', 'Jira'],
    tariffMin: 90,
    tariffMax: 105,
    availability: 'Disponible en 5 días',
    description: 'Analista QA junior con 1.5 años de experiencia. Especialista en pruebas automatizadas y manuales. Conocimiento en diferentes navegadores y dispositivos.',
  },
  {
    id: 'devops-001',
    name: 'Roberto Sánchez',
    role: 'Ingeniero DevOps',
    seniority: 'Sr',
    mode: 'Remoto',
    skills: ['Kubernetes', 'Docker', 'AWS', 'Terraform', 'GitLab CI/CD'],
    tariffMin: 140,
    tariffMax: 150,
    availability: 'Disponible en 3 semanas',
    description: 'Ingeniero DevOps senior con 10+ años de experiencia. Experto en orquestación de contenedores, infraestructura como código y automatización de pipelines. Especialista en AWS y Kubernetes.',
  },
  {
    id: 'ai-001',
    name: 'Elena Gómez',
    role: 'AI Developer',
    seniority: 'Sr',
    mode: 'Remoto',
    skills: ['Python', 'TensorFlow', 'PyTorch', 'Machine Learning', 'LLMs'],
    tariffMin: 140,
    tariffMax: 150,
    availability: 'Disponible en 2 semanas',
    description: 'AI Developer senior con 8+ años de experiencia en machine learning y deep learning. Especialista en modelos de lenguaje, visión por computadora y sistemas de recomendación. Experiencia con LLMs y fine-tuning.',
  },
  {
    id: 'ds-001',
    name: 'Martín Flores',
    role: 'Data Scientist',
    seniority: 'Sr',
    mode: 'Remoto',
    skills: ['Python', 'SQL', 'Spark', 'Scikit-learn', 'Tableau'],
    tariffMin: 130,
    tariffMax: 145,
    availability: 'Disponible en 1 semana',
    description: 'Data Scientist senior con 9+ años de experiencia en análisis de datos y modelado predictivo. Especialista en big data, estadística avanzada y visualización de datos. Experiencia con Spark y herramientas de BI.',
  },
];

export const rolOptions = ['Developer', 'Arquitecto', 'Ingeniero de Software', 'Ingeniero DevOps', 'AI Developer', 'Data Scientist', 'Analista'];
export const seniorityOptions = ['Jr', 'Sr'];
export const modeOptions = ['Remoto', 'Presencial'];
