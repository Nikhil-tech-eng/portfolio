"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Mail,
  MapPin,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Profile, Project, SectionKey, TimelineItem } from "@/lib/types";

const gradientStyles = [
  "from-blue-500/80 via-indigo-500/70 to-purple-500/80",
  "from-emerald-500/80 via-cyan-500/70 to-blue-500/80",
  "from-fuchsia-500/80 via-pink-500/70 to-orange-400/80",
  "from-amber-400/80 via-orange-500/70 to-rose-500/80",
];

function techList(techStack: Project["techStack"]) {
  if (Array.isArray(techStack)) return techStack;
  return techStack
    .split(",")
    .map((item) => item.trim().replace(/^and\s+/i, ""))
    .filter(Boolean);
}

function AnswerShell({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`glass-panel overflow-hidden rounded-[1.75rem] ${className}`}>
      <div className="border-b border-white/30 px-5 py-4 dark:border-white/8 sm:px-6">
        <h2 className="text-sm font-semibold tracking-[-0.01em] text-neutral-800 dark:text-neutral-100">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function ProjectMedia({ project, index }: { project: Project; index: number }) {
  const [failed, setFailed] = useState(!project.image);

  if (failed) {
    return (
      <div className={`flex h-full w-full items-end bg-gradient-to-br p-5 ${gradientStyles[index % gradientStyles.length]}`}>
        <span className="max-w-[90%] text-2xl font-bold leading-[0.95] tracking-[-0.045em] text-white drop-shadow-sm">
          {project.title}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={project.image}
      alt={project.title}
      fill
      sizes="(max-width: 640px) 78vw, 310px"
      className="object-cover transition-transform duration-500 group-hover:scale-[1.035]"
      onError={() => setFailed(true)}
    />
  );
}

function LinkButton({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-black/8 bg-white/60 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:-translate-y-0.5 hover:bg-white dark:border-white/10 dark:bg-white/8 dark:text-neutral-200 dark:hover:bg-white/12"
    >
      {icon}
      {label}
    </a>
  );
}

function ProjectModal({
  project,
  index,
  profile,
  onClose,
}: {
  project: Project;
  index: number;
  profile: Profile;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/25 p-4 backdrop-blur-md dark:bg-black/55"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        className="glass-panel glass-strong custom-scrollbar relative max-h-[88svh] w-full max-w-2xl overflow-y-auto rounded-[2rem]"
        initial={{ opacity: 0, y: 26, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 320, damping: 29 }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={profile.ui.closeDetails}
          className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/45 bg-white/70 text-neutral-700 shadow-sm backdrop-blur-xl transition hover:scale-105 dark:border-white/10 dark:bg-black/35 dark:text-white"
        >
          <X size={18} />
        </button>

        <div className="relative aspect-[16/9] overflow-hidden rounded-t-[2rem]">
          <ProjectMedia project={project} index={index} />
        </div>
        <div className="p-6 sm:p-8">
          <h3 className="pr-8 text-3xl font-bold tracking-[-0.045em] sm:text-4xl">{project.title}</h3>
          <p className="mt-3 text-[15px] leading-7 text-neutral-600 dark:text-neutral-300">{project.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {techList(project.techStack).map((tech) => (
              <span key={tech} className="rounded-full border border-black/7 bg-white/45 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:border-white/9 dark:bg-white/6 dark:text-neutral-300">
                {tech}
              </span>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <LinkButton href={project.github} label={profile.ui.github} icon={<GitBranch size={14} />} />
            <LinkButton href={project.live} label={profile.ui.liveDemo} icon={<ArrowUpRight size={14} />} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function MeCard({ profile }: { profile: Profile }) {
  return (
    <AnswerShell title={profile.ui.sectionHeadings.me}>
      <div className="grid gap-5 p-5 sm:grid-cols-[128px_1fr] sm:p-6">
        <div className="relative mx-auto aspect-square w-32 overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-200/70 via-purple-200/70 to-orange-200/70 dark:from-blue-900/50 dark:via-purple-900/50 dark:to-orange-900/50">
          <Image src={profile.avatar} alt={profile.name} fill sizes="128px" className="object-contain p-1" />
        </div>
        <div className="flex min-w-0 flex-col justify-center">
          <h3 className="text-xl font-bold tracking-[-0.03em]">{profile.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400">
            <MapPin size={14} /> {profile.location}
          </p>
          <p className="mt-4 text-sm leading-6 text-neutral-600 dark:text-neutral-300">{profile.shortBio}</p>
          <a
            href={profile.resume}
            download
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-neutral-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Download size={14} /> {profile.ui.downloadResume}
          </a>
        </div>
      </div>
    </AnswerShell>
  );
}

function ProjectsCard({ profile }: { profile: Profile }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  return (
    <>
      <AnswerShell title={profile.ui.sectionHeadings.projects}>
        <div className="custom-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto p-5 sm:p-6">
          {profile.projects.map((project, index) => (
            <article key={project.title} className="glass-panel group w-[78vw] max-w-[310px] shrink-0 snap-start overflow-hidden rounded-3xl shadow-[0_10px_35px_rgba(20,24,38,0.08)]">
              <button
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`${profile.ui.viewDetails}: ${project.title}`}
                className="block w-full text-left"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <ProjectMedia project={project} index={index} />
                </div>
                <div className="p-4 pb-3">
                  <h3 className="line-clamp-1 text-base font-bold tracking-[-0.025em]">{project.title}</h3>
                  <p className="mt-1.5 line-clamp-2 min-h-10 text-xs leading-5 text-neutral-600 dark:text-neutral-300">{project.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    {profile.ui.viewDetails} <ArrowUpRight size={13} />
                  </span>
                </div>
              </button>
              <div className="flex gap-2 px-4 pb-4">
                <LinkButton href={project.github} label={profile.ui.github} icon={<GitBranch size={14} />} />
                <LinkButton href={project.live} label={profile.ui.liveDemo} icon={<ExternalLink size={14} />} />
              </div>
            </article>
          ))}
        </div>
      </AnswerShell>
      <AnimatePresence>
        {selectedIndex !== null ? (
          <ProjectModal
            project={profile.projects[selectedIndex]}
            index={selectedIndex}
            profile={profile}
            onClose={() => setSelectedIndex(null)}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}

function SkillsCard({ profile }: { profile: Profile }) {
  const groups = Object.entries(profile.skills) as Array<[keyof Profile["skills"], string[]]>;
  return (
    <AnswerShell title={profile.ui.sectionHeadings.skills}>
      <div className="space-y-6 p-5 sm:p-6">
        {groups.map(([group, skills]) => (
          <div key={group}>
            <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
              {profile.ui.skillGroups[group]}
            </h3>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span key={skill} className="rounded-full border border-white/50 bg-white/48 px-3.5 py-2 text-xs font-medium shadow-[0_2px_12px_rgba(30,35,50,0.05)] dark:border-white/9 dark:bg-white/7">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AnswerShell>
  );
}

function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <div className="p-5 sm:p-6">
      {items.map((item, index) => {
        const title = item.company || item.institution || "";
        const subtitle = item.role || [item.degree, item.field].filter(Boolean).join(" · ");
        return (
          <article key={`${title}-${item.endDate}`} className="relative grid grid-cols-[20px_1fr] gap-3 pb-7 last:pb-0">
            <div className="relative flex justify-center">
              <span className="relative z-10 mt-1 h-3 w-3 rounded-full border-[3px] border-white bg-blue-500 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:border-neutral-900" />
              {index < items.length - 1 ? <span className="absolute bottom-[-4px] top-3 w-px bg-black/10 dark:bg-white/12" /> : null}
            </div>
            <div>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <div>
                  <h3 className="text-sm font-bold leading-5">{subtitle}</h3>
                  <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-300">{title}</p>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  {[item.startDate, item.endDate].filter(Boolean).join(" — ")}
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{item.location}</p>
              {item.highlights.length ? (
                <ul className="mt-3 space-y-1.5 text-xs leading-5 text-neutral-600 dark:text-neutral-300">
                  {item.highlights.map((highlight) => (
                    <li key={highlight} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-400" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function FunCard({ profile }: { profile: Profile }) {
  return (
    <AnswerShell title={profile.ui.sectionHeadings.fun}>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {profile.hobbies.map((hobby) => (
            <span key={hobby} className="rounded-full border border-white/50 bg-white/48 px-3.5 py-2 text-xs font-semibold dark:border-white/9 dark:bg-white/7">
              {hobby}
            </span>
          ))}
        </div>
        <div className="custom-scrollbar -mx-5 mt-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6">
          {profile.funFacts.map((fact, index) => (
            <article key={fact} className={`w-64 shrink-0 snap-start rounded-2xl bg-gradient-to-br p-[1px] ${gradientStyles[index % gradientStyles.length]}`}>
              <div className="flex h-full min-h-32 items-end rounded-[15px] bg-white/86 p-4 text-sm font-medium leading-6 text-neutral-700 backdrop-blur-xl dark:bg-neutral-950/85 dark:text-neutral-200">
                {fact}
              </div>
            </article>
          ))}
        </div>
      </div>
    </AnswerShell>
  );
}

function ContactCard({ profile }: { profile: Profile }) {
  const [copied, setCopied] = useState(false);
  const socialLinks = useMemo(
    () => [
      { platform: profile.ui.github, url: profile.contact.github },
      { platform: profile.ui.linkedin, url: profile.contact.linkedin },
      ...profile.contact.otherSocials,
    ],
    [profile],
  );

  const copyEmail = async () => {
    await navigator.clipboard.writeText(profile.contact.email);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <>
      <AnswerShell title={profile.ui.sectionHeadings.contact}>
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-white/45 bg-white/40 p-4 dark:border-white/9 dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between">
            <a href={`mailto:${profile.contact.email}`} className="flex min-w-0 items-center gap-3 font-semibold tracking-[-0.02em]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-500 text-white"><Mail size={17} /></span>
              <span className="truncate text-sm">{profile.contact.email}</span>
            </a>
            <button
              type="button"
              onClick={copyEmail}
              aria-label={profile.ui.copyEmail}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-black/7 bg-white/65 text-neutral-600 transition hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/8 dark:text-neutral-300"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {socialLinks.filter((social) => social.url).map((social) => (
              <a
                key={social.platform}
                href={social.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-white/45 bg-white/36 px-4 py-3 text-xs font-semibold transition hover:-translate-y-0.5 hover:bg-white/60 dark:border-white/9 dark:bg-white/5 dark:hover:bg-white/9"
              >
                {social.platform}<ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        </div>
      </AnswerShell>
      <AnimatePresence>
        {copied ? (
          <motion.div
            role="status"
            className="glass-panel fixed left-1/2 top-20 z-[90] -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {profile.ui.emailCopied}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export function AnswerCard({ section, profile }: { section: SectionKey; profile: Profile }) {
  switch (section) {
    case "me":
      return <MeCard profile={profile} />;
    case "projects":
      return <ProjectsCard profile={profile} />;
    case "skills":
      return <SkillsCard profile={profile} />;
    case "experience":
      return <AnswerShell title={profile.ui.sectionHeadings.experience}><Timeline items={profile.experience} /></AnswerShell>;
    case "education":
      return <AnswerShell title={profile.ui.sectionHeadings.education}><Timeline items={profile.education} /></AnswerShell>;
    case "fun":
      return <FunCard profile={profile} />;
    case "contact":
      return <ContactCard profile={profile} />;
  }
}
