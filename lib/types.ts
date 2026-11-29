export type SectionKey =
  | "me"
  | "projects"
  | "skills"
  | "experience"
  | "education"
  | "fun"
  | "contact";

export interface Project {
  title: string;
  description: string;
  techStack: string | string[];
  image: string;
  github: string;
  live: string;
}

export interface TimelineItem {
  company?: string;
  institution?: string;
  role?: string;
  degree?: string;
  field?: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface Profile {
  name: string;
  role: string;
  siteUrl: string;
  shortBio: string;
  location: string;
  avatar: string;
  resume: string;
  ui: {
    greeting: string;
    wave: string;
    contactButton: string;
    askPlaceholder: string;
    sendQuestion: string;
    lightTheme: string;
    darkTheme: string;
    startOver: string;
    typing: string;
    assistantLabel: string;
    downloadResume: string;
    viewDetails: string;
    closeDetails: string;
    github: string;
    linkedin: string;
    liveDemo: string;
    copyEmail: string;
    emailCopied: string;
    fallback: string;
    sectionHeadings: Record<SectionKey, string>;
    skillGroups: Record<"languages" | "frameworks" | "tools", string>;
    quickActions: Array<{
      key: SectionKey;
      label: string;
      question: string;
    }>;
  };
  skills: Record<"languages" | "frameworks" | "tools", string[]>;
  projects: Project[];
  experience: TimelineItem[];
  education: TimelineItem[];
  contact: {
    email: string;
    linkedin: string;
    github: string;
    otherSocials: Array<{ platform: string; url: string }>;
  };
  funFacts: string[];
  hobbies: string[];
  faq: Array<{
    section: SectionKey;
    keywords: string[];
    answer: string;
  }>;
}
