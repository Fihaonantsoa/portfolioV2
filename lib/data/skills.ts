// Source unique des compétences : affichées par la section Compétences et lues par le chatbot.
import type { ElementType } from 'react'
import type { IconType } from 'react-icons'
import {
  SiPython, SiPhp, SiKotlin,
  SiTailwindcss, SiReact, SiLaravel, SiNextdotjs,
  SiBootstrap, SiVuedotjs,
  SiMysql, SiPostgresql,
  SiGit, SiGithub, SiLinux,
  SiJavascript, SiTypescript, SiCss, SiHtml5,
} from 'react-icons/si'
import { FaJava, FaMicrosoft, FaPaintBrush } from 'react-icons/fa'
import { CodeIcon, GlobeIcon, DatabaseIcon, WrenchIcon, Palette } from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
export interface Skill {
  name: string
  icon: IconType | ElementType
  color: string
}

export interface Category {
  key: string
  label_fr: string
  label_en: string
  icon: ElementType
  skills: Skill[]
}

// ─── Données ──────────────────────────────────────────────────────────────────
export const categories: Category[] = [
  {
    key: 'languages',
    label_fr: 'Langages de programmation',
    label_en: 'Programming Languages',
    icon: CodeIcon,
    skills: [
      { name: 'Python',     icon: SiPython,     color: '#3776AB' },
      { name: 'PHP',        icon: SiPhp,        color: '#777BB4' },
      { name: 'Java',       icon: FaJava,       color: '#007396' },
      { name: 'Kotlin',     icon: SiKotlin,     color: '#7F52FF' },
      { name: 'JavaScript', icon: SiJavascript, color: '#F7DF1E' },
      { name: 'TypeScript', icon: SiTypescript, color: '#3178C6' },
    ],
  },
  {
    key: 'web',
    label_fr: 'Technologies Web & Mobile',
    label_en: 'Web & Mobile Technologies',
    icon: GlobeIcon,
    skills: [
      { name: 'TailwindCSS',  icon: SiTailwindcss, color: '#06B6D4' },
      { name: 'React',        icon: SiReact,       color: '#61DAFB' },
      { name: 'Laravel',      icon: SiLaravel,     color: '#FF2D20' },
      { name: 'Next.js',      icon: SiNextdotjs,   color: '#000000' },
      { name: 'React Native', icon: SiReact,       color: '#61DAFB' },
      { name: 'Bootstrap',    icon: SiBootstrap,   color: '#7952B3' },
      { name: 'Vue.js',       icon: SiVuedotjs,    color: '#4FC08D' },
      { name: 'HTML5',        icon: SiHtml5,       color: '#E34F26' },
      { name: 'CSS3',         icon: SiCss,         color: '#1572B6' },
    ],
  },
  {
    key: 'data',
    label_fr: 'Bases de données',
    label_en: 'Databases',
    icon: DatabaseIcon,
    skills: [
      { name: 'MySQL',      icon: SiMysql,      color: '#4479A1' },
      { name: 'PostgreSQL', icon: SiPostgresql, color: '#4169E1' },
    ],
  },
  {
    key: 'tools',
    label_fr: 'Outils & Environnement',
    label_en: 'Tools & Environment',
    icon: WrenchIcon,
    skills: [
      { name: 'Microsoft Office', icon: FaMicrosoft,  color: '#D83B01' },
      { name: 'Git',              icon: SiGit,        color: '#F05032' },
      { name: 'GitHub',           icon: SiGithub,     color: '#181717' },
      { name: 'Linux',            icon: SiLinux,      color: '#FCC624' },
      { name: 'Photoshop',        icon: FaPaintBrush, color: '#31A8FF' },
      { name: 'Canva',            icon: Palette,      color: '#00C4CC' },
    ],
  },
]
