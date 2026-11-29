"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronRight,
  Github,
  Layers3,
  Laugh,
  Moon,
  PartyPopper,
  RotateCcw,
  Sun,
  UserRoundPen,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AnswerCard } from "@/components/AnswerCards";
import { Background } from "@/components/Background";
import type { Profile, SectionKey } from "@/lib/types";

type Turn = {
  id: number;
  question: string;
  answer: string;
  section: SectionKey | null;
  revealed: boolean;
};

const actionStyles: Record<SectionKey, { color: string; icon: typeof Laugh }> = {
  me: { color: "#149c91", icon: Laugh },
  projects: { color: "#2aaa5c", icon: BriefcaseBusiness },
  skills: { color: "#805adf", icon: Layers3 },
  fun: { color: "#d94faf", icon: PartyPopper },
  contact: { color: "#dc8c20", icon: UserRoundPen },
  experience: { color: "#4177d9", icon: BriefcaseBusiness },
  education: { color: "#856ed9", icon: Layers3 },
};

function findReply(profile: Profile, question: string, preferred?: SectionKey) {
  if (preferred) {
    const faq = profile.faq.find((entry) => entry.section === preferred);
    return { answer: faq?.answer ?? profile.ui.fallback, section: preferred };
  }

  const normalizedQuestion = question.toLocaleLowerCase().trim();
  const candidates = profile.faq.flatMap((entry) =>
    entry.keywords.map((keyword) => ({ entry, keyword: keyword.toLocaleLowerCase() })),
  );
  const match = candidates
    .filter(({ keyword }) => normalizedQuestion.includes(keyword) || keyword.includes(normalizedQuestion))
    .sort((a, b) => b.keyword.length - a.keyword.length)[0];

  return match
    ? { answer: match.entry.answer, section: match.entry.section }
    : { answer: profile.ui.fallback, section: null };
}

function ThemeButton({ dark, profile, onToggle }: { dark: boolean; profile: Profile; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? profile.ui.lightTheme : profile.ui.darkTheme}
      className="glass-panel grid h-8 w-8 place-items-center rounded-full text-neutral-600 transition hover:-translate-y-0.5 hover:scale-105 dark:text-neutral-200"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "sun" : "moon"}
          initial={{ opacity: 0, rotate: -30, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 30, scale: 0.7 }}
          transition={{ duration: 0.18 }}
        >
          {dark ? <Sun size={14} /> : <Moon size={14} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function QuickActions({
  profile,
  compact,
  disabled,
  onSelect,
}: {
  profile: Profile;
  compact: boolean;
  disabled: boolean;
  onSelect: (question: string, key: SectionKey) => void;
}) {
  return (
    <div
      className={`custom-scrollbar flex w-full gap-3 overflow-x-auto px-1 pb-1 sm:justify-center ${compact ? "max-w-2xl" : "max-w-[814px] sm:grid sm:grid-cols-5 sm:gap-4"}`}
    >
      {profile.ui.quickActions.map((action) => {
        const config = actionStyles[action.key];
        const Icon = config.icon;
        return (
          <motion.button
            key={action.key}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(action.question, action.key)}
            whileHover={{ y: -3, scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            className={`quick-action group shrink-0 rounded-2xl text-neutral-700 disabled:cursor-not-allowed disabled:opacity-55 dark:text-neutral-100 ${
              compact
                ? "flex h-12 items-center gap-2.5 px-4"
                : "flex h-[88px] min-w-[112px] flex-col items-center justify-center gap-2 px-4 sm:h-[95px] sm:min-w-0"
            }`}
          >
            <Icon size={compact ? 17 : 22} strokeWidth={2} style={{ color: config.color }} />
            <span className={compact ? "text-xs font-semibold" : "text-sm font-medium"}>{action.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

function Composer({
  profile,
  value,
  disabled,
  onChange,
  onSubmit,
}: {
  profile: Profile;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="w-full max-w-[640px]">
      <div className="composer-glass flex h-14 items-center rounded-full p-1.5 pl-5 sm:pl-6">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          autoComplete="off"
          placeholder={profile.ui.askPlaceholder}
          aria-label={profile.ui.askPlaceholder}
          className="relative z-10 min-w-0 flex-1 bg-transparent pr-3 text-base text-neutral-800 outline-none placeholder:text-[#9ca3af] disabled:opacity-60 dark:text-neutral-100 dark:placeholder:text-neutral-400"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label={profile.ui.sendQuestion}
          className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#3b82f6] text-white shadow-[0_5px_14px_rgba(37,99,235,0.24)] transition duration-200 hover:scale-105 hover:bg-[#2f73df] disabled:cursor-not-allowed disabled:bg-[#75a9ef] disabled:hover:scale-100"
        >
          <ArrowRight size={19} />
        </button>
      </div>
    </form>
  );
}

function TypingDots({ profile }: { profile: Profile }) {
  return (
    <div className="flex items-center gap-2" role="status" aria-label={profile.ui.typing}>
      <div className="glass-panel flex h-10 items-center gap-1.5 rounded-2xl rounded-bl-md px-4">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400"
            animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
            transition={{ repeat: Infinity, duration: 0.8, delay: index * 0.14 }}
          />
        ))}
      </div>
      <span className="sr-only">{profile.ui.typing}</span>
    </div>
  );
}

export function ChatPortfolio({ profile }: { profile: Profile }) {
  const [dark, setDark] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [typing, setTyping] = useState(false);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const isChat = turns.length > 0;

  const initials = useMemo(
    () => profile.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    [profile.name],
  );

  useEffect(() => {
    const saved = window.localStorage.getItem("portfolio-theme");
    const nextDark = saved === "dark";
    const frame = window.requestAnimationFrame(() => {
      setDark(nextDark);
      document.documentElement.classList.toggle("dark", nextDark);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!isChat) return;
    const frame = window.requestAnimationFrame(() => {
      scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isChat, turns, typing]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const toggleTheme = () => {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    window.localStorage.setItem("portfolio-theme", nextDark ? "dark" : "light");
  };

  const ask = (question: string, preferred?: SectionKey) => {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || typing) return;
    const reply = findReply(profile, cleanQuestion, preferred);
    const id = Date.now();
    setInput("");
    setTyping(true);
    setTurns((current) => [...current, { id, question: cleanQuestion, ...reply, revealed: false }]);

    timerRef.current = window.setTimeout(() => {
      setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, revealed: true } : turn)));
      setTyping(false);
      timerRef.current = null;
    }, 780);
  };

  const reset = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setTurns([]);
    setTyping(false);
    setInput("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(input);
  };

  const handleContact = () => {
    const contactAction = profile.ui.quickActions.find((action) => action.key === "contact");
    if (contactAction) ask(contactAction.question, contactAction.key);
  };

  return (
    <main className="relative min-h-[100svh] overflow-x-hidden">
      <Background />

      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-3 py-3 sm:px-6 sm:py-5">
        <a
          href="https://github.com/nikhil-tech-eng"
          target="_blank"
          rel="noreferrer"
          className="github-pill flex h-9 items-center gap-2 rounded-full px-3 text-[11px] font-medium text-neutral-700 transition hover:-translate-y-0.5 hover:bg-white sm:h-11 sm:gap-2.5 sm:px-4 sm:text-sm"
        >
          <Github size={15} strokeWidth={2.1} />
          <span>View my GitHub</span>
          <ChevronRight size={14} strokeWidth={2} />
        </a>
        <div className="flex items-center gap-2">
          {isChat ? (
            <button
              type="button"
              onClick={reset}
              aria-label={profile.ui.startOver}
              className="glass-panel grid h-8 w-8 place-items-center rounded-full text-neutral-600 transition hover:-translate-y-0.5 dark:text-neutral-200"
            >
              <RotateCcw size={13} />
            </button>
          ) : null}
          <ThemeButton dark={dark} profile={profile} onToggle={toggleTheme} />
          <button
            type="button"
            onClick={handleContact}
            disabled={typing}
            className="glass-panel h-8 rounded-full px-3 text-[11px] font-medium text-neutral-600 transition hover:-translate-y-0.5 hover:scale-[1.02] disabled:opacity-50 dark:text-neutral-200"
          >
            {profile.ui.contactButton}
          </button>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {!isChat ? (
          <motion.section
            key="landing"
            className="relative z-10 h-[100svh] overflow-hidden px-3 text-center sm:px-5"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.35 }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-1/2 z-0 -translate-x-1/2 translate-y-[68%] select-none whitespace-nowrap text-[17vw] font-black leading-[0.8] tracking-[-0.04em] text-black/[0.035] dark:text-white/[0.04]"
            >
              NIKHIL
            </div>

            <motion.div
              className="relative z-10 mx-auto flex h-[100svh] min-h-[700px] w-full max-w-[850px] flex-col items-center pt-[clamp(6.5rem,16.5vh,11.25rem)]"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                onClick={reset}
                aria-label={profile.ui.startOver}
                className="logo-tile mb-3 grid h-11 w-11 place-items-center rounded-xl bg-white text-[13px] font-black tracking-[-0.04em] text-neutral-950 shadow-[0_10px_28px_rgba(30,35,50,0.10),0_2px_6px_rgba(30,35,50,0.07)] transition duration-200 hover:-translate-y-1 dark:bg-white dark:text-neutral-950"
              >
                {initials}
              </button>
              <p className="text-[clamp(1.22rem,1.5vw,1.75rem)] font-medium leading-tight tracking-[-0.025em] text-neutral-800 dark:text-neutral-200">
                {profile.ui.greeting} {profile.name} <span aria-hidden="true">{profile.ui.wave}</span>
              </p>
              <h1 className="mt-2 whitespace-nowrap text-[clamp(2.35rem,5.5vw,5.5rem)] font-black leading-[0.92] tracking-[-0.055em] text-neutral-950 dark:text-white">
                {profile.role}
              </h1>

              <motion.div
                layoutId="portfolio-avatar"
                className="relative z-10 mt-5 h-[200px] w-[200px] sm:h-[235px] sm:w-[235px]"
                initial={false}
                animate={{ opacity: 1, y: [0, -5, 0], scale: 1 }}
                transition={{
                  opacity: { duration: 0.65, delay: 0.12 },
                  scale: { duration: 0.65, delay: 0.12 },
                  y: { repeat: Infinity, duration: 5.2, ease: "easeInOut", delay: 0.3 },
                }}
              >
                <Image src={profile.avatar} alt={profile.name} fill priority sizes="(max-width: 640px) 200px, 235px" className="object-contain" />
              </motion.div>

              <div className="mt-3 flex w-full flex-col items-center gap-3.5">
                <Composer profile={profile} value={input} disabled={typing} onChange={setInput} onSubmit={handleSubmit} />
                <QuickActions profile={profile} compact={false} disabled={typing} onSelect={ask} />
              </div>
            </motion.div>

          </motion.section>
        ) : (
          <motion.section
            key="chat"
            className="relative z-10 mx-auto min-h-[100svh] w-full max-w-3xl px-4 pb-52 pt-28 sm:px-6 sm:pb-44 sm:pt-32"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div layoutId="portfolio-avatar" className="fixed left-1/2 top-[4.35rem] z-40 h-14 w-14 -translate-x-1/2 rounded-2xl border border-white/55 bg-white/45 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-white/8">
              <Image src={profile.avatar} alt={profile.name} fill sizes="56px" className="object-contain p-0.5" />
            </motion.div>

            <div className="space-y-7">
              {turns.map((turn) => (
                <div key={turn.id} className="space-y-4">
                  <motion.div
                    className="flex justify-end"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="max-w-[85%] rounded-3xl rounded-br-md bg-[#0879eb] px-4 py-3 text-sm leading-6 text-white shadow-[0_10px_28px_rgba(8,121,235,0.2)]">
                      {turn.question}
                    </div>
                  </motion.div>

                  {turn.revealed ? (
                    <motion.div
                      className="space-y-3"
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="relative mt-1 h-8 w-8 shrink-0 overflow-hidden rounded-xl border border-white/50 bg-white/50 dark:border-white/10 dark:bg-white/7">
                          <Image src={profile.avatar} alt={profile.ui.assistantLabel} fill sizes="32px" className="object-contain" />
                        </div>
                        <div className="glass-panel max-w-[calc(100%-2.65rem)] rounded-3xl rounded-bl-md px-4 py-3 text-sm leading-6 text-neutral-700 dark:text-neutral-200">
                          {turn.answer}
                        </div>
                      </div>

                      {turn.section ? (
                        <div className="pl-0 sm:pl-[2.65rem]">
                          <AnswerCard section={turn.section} profile={profile} />
                        </div>
                      ) : (
                        <div className="pl-0 sm:pl-[2.65rem]">
                          <QuickActions profile={profile} compact disabled={typing} onSelect={ask} />
                        </div>
                      )}
                    </motion.div>
                  ) : null}
                </div>
              ))}
              {typing ? <TypingDots profile={profile} /> : null}
              <div ref={scrollAnchorRef} className="h-2" />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {isChat ? (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
        >
          <QuickActions profile={profile} compact disabled={typing} onSelect={ask} />
          <Composer profile={profile} value={input} disabled={typing} onChange={setInput} onSubmit={handleSubmit} />
        </motion.div>
      ) : null}
    </main>
  );
}
