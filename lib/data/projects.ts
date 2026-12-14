// Source unique des projets : affichés par la section Projets et lus par le chatbot.

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ProjectMedia {
  type: 'image' | 'slides' | 'mobile'
  sources: string[]
  poster?: string
}

export interface Project {
  id: number
  title: string
  title_en: string
  description: string
  description_en: string
  tags: string[]
  media: ProjectMedia
  github?: string      // Frontend
  githubBack?: string  // Backend
  live?: string
  isPrivate?: boolean
  featured?: boolean
  status_fr: string
  status_en: string
}

// ─── Données projets ──────────────────────────────────────────────────────────
export const projects: Project[] = [
  // ⭐ PROJET PHARE : STAGECONNECT
  {
    id: 0,
    title: "StageConnect – Plateforme de gestion de stages",
    title_en: "StageConnect – Internship Management Platform",
    description:
      "Plateforme web complète de mise en relation entre candidats et entreprises pour la gestion des stages. API REST Python (FastAPI) avec frontend Next.js. Gestion des offres, candidatures, entretiens, messagerie et notifications.",
    description_en:
      "Comprehensive web platform connecting candidates and companies for internship management. Python REST API (FastAPI) with a Next.js frontend. Offers, applications, interviews, messaging, and notifications management.",
    tags: ["Python", "FastAPI", "Next.js", "PostgreSQL", "TypeScript"],
    media: {
      type: "slides",
      sources: [
        "/images/Accueil.png",
        "/images/dashboardEtudiant.png",
        "/images/dashboardEntreprise.png",
      ],
    },
    github: "https://github.com/Fihaonantsoa/front_next_stageconnect",
    githubBack: "https://github.com/Fihaonantsoa/back_stageconnect",
    featured: true,
    status_fr: "Projet phare",
    status_en: "Featured project",
  },

  // Autres projets
  {
    id: 1,
    title: "Mobile Money Manager (Mvola)",
    title_en: "Mobile Money Manager (Mvola)",
    description:
      "Application web de gestion de mobile money avec JSP, Servlet et MySQL. Gestion des envois, retraits, frais, génération PDF et notifications par email.",
    description_en:
      "Web application for mobile money management with JSP, Servlet and MySQL. Manage transfers, withdrawals, fees, PDF generation and email notifications.",
    tags: ["Java/JSP", "Servlets", "MySQL", "HTML/CSS", "JavaScript"],
    media: {
      type: "slides",
      sources: ["/images/mobilemoney1.png", "/images/mobilemoney2.png", "/images/mobilemoney3.png"],
    },
    github: "https://github.com/Fihaonantsoa/MobileMoney",
    status_fr: "Projet récent",
    status_en: "Recent project",
  },
  {
    id: 2,
    title: "App Mobile de suivi de vente & stock (Biocfa)",
    title_en: "Sales & Stock Tracker Mobile App (Biocfa)",
    description:
      "Application mobile React Native pour le suivi des ventes et de la gestion des stocks. Projet confidentiel pour un client.",
    description_en:
      "React Native mobile application for sales tracking and inventory management. Confidential project for a client.",
    tags: ["React Native", "Expo", "TypeScript"],
    media: {
      type: "mobile",
      sources: ["/images/native_bio1.png", "/images/native_bio2.png", "/images/native_bio3.png"],
    },
    isPrivate: true,
    status_fr: "Projet client (Confidentiel)",
    status_en: "Client project (Confidential)",
  },
  {
    id: 3,
    title: "Gestion des fichiers d'enquête",
    title_en: "Survey files management",
    description:
      "Application web de gestion des fichiers d'enquête, adaptée à la hiérarchie administrative de Madagascar (national, régional, communal, ...)",
    description_en:
      "Web application for managing survey files, designed to align with Madagascar's administrative hierarchy (national, regional, communal levels)",
    tags: ["Laravel", "React", "MySQL"],
    media: {
      type: "slides",
      sources: ["/images/enquete.png", "/images/enquete1.png"],
    },
    isPrivate: true,
    status_fr: "Projet de stage (Confidentiel)",
    status_en: "Internship project (Confidential)",
  },
  {
    id: 4,
    title: "Gestion de paiement eau & électricité",
    title_en: "Water & Electricity Payment Management",
    description:
      "Application web de gestion et de suivi des paiements d'eau et d'électricité. Développée en PHP avec une interface moderne Bootstrap.",
    description_en:
      "Web application for managing and tracking water and electricity payments. Built with PHP and a modern Bootstrap interface.",
    tags: ["PHP", "Laravel", "Bootstrap", "PostgreSQL"],
    media: {
      type: "slides",
      sources: ["/images/php.png", "/images/php2.png"],
    },
    github: "https://github.com/FIhaonantsoa/Gestion-de-Paiement.git",
    status_fr: "Projet académique",
    status_en: "Academic project",
  },
  {
    id: 5,
    title: "Gestion d'emploi du temps",
    title_en: "Schedule Management",
    description:
      "Application desktop de gestion d'emploi du temps avec Java Swing et PostgreSQL. Interface intuitive pour la planification et le suivi des cours.",
    description_en:
      "Desktop application for schedule management with Java Swing and PostgreSQL. Intuitive interface for course planning and tracking.",
    tags: ["Java Swing", "MySQL"],
    media: {
      type: "slides",
      sources: ["/images/java.png", "/images/java2.webp", "/images/java3.webp"],
    },
    github: "https://github.com/FIhaonantsoa/Empoi-du-temps.git",
    status_fr: "Projet académique",
    status_en: "Academic project",
  },
  {
    id: 6,
    title: "Location automobile",
    title_en: "Car Rental Management",
    description:
      "Application web de location automobile avec VueJs et MySQL. Interface moderne pour la gestion des véhicules, des réservations et des clients.",
    description_en:
      "Web application for car rental management with VueJs and MySQL. Modern interface for managing vehicles, reservations and customers.",
    tags: ["VueJs", "TailwindCSS", "PHP", "MySQL"],
    media: {
      type: "slides",
      sources: ["/images/vuejs.png", "/images/vue2.jpg"],
    },
    github: "https://github.com/FIhaonantsoa/Location-automobile.git",
    status_fr: "Projet académique",
    status_en: "Academic project",
  },
  {
    id: 7,
    title: "Suivi de l'état du système",
    title_en: "System Health Tracker",
    description:
      "Application de surveillance et de suivi de l'état du système, avec visualisation des métriques en temps réel",
    description_en:
      "Desktop application for system health monitoring and tracking, featuring real-time metrics visualization",
    tags: ["React", "NodeJs", "Recharts"],
    media: {
      type: "slides",
      sources: ["/images/sysctl2.png"],
    },
    github: "https://github.com/FIhaonantsoa/EtatSysteme.git",
    status_fr: "Projet académique",
    status_en: "Academic project",
  },
]
