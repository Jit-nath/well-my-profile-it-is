"use client";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

type TabKind = "terminal" | "resume" | "contact" | "about";
type Line = { text: string; kind?: "command" | "muted" | "accent" | "error" | "success" | "headline" };
type Tab = { id: string; title: string; kind: TabKind; lines: Line[] };

const glyphs: Record<string, string[]> = {
  H: ["#   #", "#   #", "#####", "#   #", "#   #"],
  E: ["#####", "#    ", "#### ", "#    ", "#####"],
  L: ["#    ", "#    ", "#    ", "#    ", "#####"],
  O: ["#####", "#   #", "#   #", "#   #", "#####"],
  V: ["#   #", "#   #", "#   #", " # # ", "  #  "],
  I: ["#####", "  #  ", "  #  ", "  #  ", "#####"],
  S: ["#####", "#    ", "#####", "    #", "#####"],
  T: ["#####", "  #  ", "  #  ", "  #  ", "  #  "],
  R: ["#### ", "#   #", "#### ", "#  # ", "#   #"],
};

const asciiHeading = Array.from({ length: 5 }, (_, row) =>
  ["HELLO", "VISITOR"].map((word) => [...word].map((letter) => glyphs[letter][row]).join(" ")).join("       "),
);

const lifeLog = [
  "2024-08  [learning]    Started building little things for the web; kept the first ugly versions.",
  "2025-01  [work]        Joined a small team and learned that shipping beats polishing forever.",
  "2025-06  [milestone]   Built a side project from a notebook sketch to a working product.",
  "2025-11  [learning]    Got curious about AI, interfaces, and the parts between the two.",
  "2026-03  [life]        Made more room for people, long walks, and offline weekends.",
  "2026-09  [now]         Still experimenting. The best work usually starts with a question.",
];

const welcome: Line[] = [
  ...asciiHeading.map((text) => ({ text, kind: "headline" as const })),
  { text: "" },
  { text: "I build AI backends and scalable systems. Type `help` to see what's running.", kind: "success" },
  { text: "" },
];

const help = [
  "AVAILABLE COMMANDS",
  "  help                 show this list",
  "  view log | log       read the life log",
  "  grep <word>          find a word in the life log",
  "  ls                   list this archive's contents",
  "  whoami               identify the person behind the keys",
  "  about                a little more about me",
  "  resume               open the resume tab",
  "  contact              open the contact tab",
  "  clear                clear this terminal",
  "  version              show this machine's version",
];

const sections: Record<Exclude<TabKind, "terminal">, { eyebrow: string; title: string; lines: string[] }> = {
  resume: { eyebrow: "FILE  /  resume.txt", title: "The short version", lines: [
    "JITENDRA  /  BUILDER, DESIGN MINDED DEVELOPER",
    "", "PROFILE", "Curious maker drawn to useful software, clear interfaces, and experiments that make people smile.",
    "", "SELECTED EXPERIENCE", "2025 — NOW   Independent projects & product work", "               Turning loose ideas into thoughtful web experiences.",
    "2024 — 2025  Learning by shipping", "               Frontend, design systems, and lots of tiny prototypes.",
    "", "TOOLS", "React · Next.js · TypeScript · CSS · curiosity", "", "Replace this sample with your real story whenever you are ready.",
  ]},
  contact: { eyebrow: "FILE  /  contact.txt", title: "Leave a signal", lines: [
    "OPEN CHANNELS", "", "EMAIL      hello@example.com", "GITHUB     github.com/your-handle", "LINKEDIN   linkedin.com/in/your-handle", "", "These are sample details. Swap in your own links in Terminal.tsx.", "Good things often start with a simple hello.",
  ]},
  about: { eyebrow: "FILE  /  about.txt", title: "A person, in brief", lines: [
    "Hey, I'm Jitendra.", "", "I like making things for the internet: useful little tools, playful interfaces, and the occasional unnecessary terminal-themed website.",
    "", "Away from the screen: long walks, good conversations, and saving links I'll definitely read later.",
    "", "This is a living archive. More chapters are still being written.",
  ]},
};

function makeTab(kind: TabKind, id = `${kind}-${Date.now()}`): Tab {
  if (kind === "terminal") return { id, title: "~/home", kind, lines: [...welcome, ...runCommand("view log | log")] };
  return { id, title: `/${kind}.txt`, kind, lines: [] };
}

function runCommand(raw: string): Line[] {
  const trimmed = raw.trim();
  const [command = "", ...args] = trimmed.split(/\s+/);
  const normalized = command.toLowerCase();
  const cmdLine: Line = { text: `visitor@JitNath:~$ ${trimmed}`, kind: "command" };
  if (!trimmed) return [];
  let result: Line[];
  if (normalized === "help") result = help.map((text) => ({ text, kind: "muted" }));
  else if ((normalized === "view" && args[0]?.toLowerCase() === "log") || normalized === "log") result = [{ text: "LIFE.LOG  /  A FEW THINGS ALONG THE WAY", kind: "accent" }, ...lifeLog.map((text) => ({ text }))];
  else if (normalized === "grep") {
    const needle = trimmed.replace(/^grep\s+/i, "").replace(/\s+life\.log$/i, "").replace(/^(['"])(.*)\1$/, "$2").trim();
    if (!needle) result = [{ text: "usage: grep <word>   (try: grep learning)", kind: "error" }];
    else {
      const matches = lifeLog.filter((entry) => entry.toLowerCase().includes(needle.toLowerCase()));
      result = matches.length ? [{ text: `Found ${matches.length} line${matches.length === 1 ? "" : "s"} matching “${needle}”:`, kind: "muted" }, ...matches.map((text) => ({ text }))] : [{ text: `No lines matched “${needle}”.`, kind: "muted" }];
    }
  } else if (normalized === "clear" || normalized === "cls") return [{ text: "__CLEAR__" }];
  else if (normalized === "ls") result = ["about.txt", "contact.txt", "life.log", "resume.txt"].map((text) => ({ text, kind: "accent" }));
  else if (normalized === "whoami") result = [{ text: "Jitendra — curious human, web maker, work in progress.", kind: "success" }];
  else if (normalized === "about") result = sections.about.lines.map((text) => ({ text }));
  else if (normalized === "resume" || normalized === "contact") result = [{ text: `Opening /${normalized}.txt in a new tab…`, kind: "success" }];
  else if (normalized === "version") result = [{ text: "JIT-OS 1.0.26  /  BUILT WITH NEXT.JS + REACT  /  HUMANWARE INSIDE", kind: "muted" }];
  else result = [{ text: `command not found: ${command}. Try “help” to see what works here.`, kind: "error" }];
  return [cmdLine, ...result];
}

function Icon({ name }: { name: "terminal" | "file" | "plus" | "close" }) {
  const paths = {
    terminal: <><path d="m4 6 6 6-6 6"/><path d="M12 18h8"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function Terminal() {
  const [tabs, setTabs] = useState<Tab[]>([makeTab("terminal", "terminal-main")]);
  const [activeId, setActiveId] = useState("terminal-main");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const activeTab = useMemo(() => tabs.find((tab) => tab.id === activeId) ?? tabs[0] ?? makeTab("terminal", "terminal-main"), [tabs, activeId]);
  const input = drafts[activeId] ?? "";

  useEffect(() => { outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight, behavior: "smooth" }); }, [activeTab?.lines]);

  function openTab(kind: TabKind) {
    const existing = tabs.find((tab) => tab.kind === kind);
    if (existing) setActiveId(existing.id);
    else { const tab = makeTab(kind); setTabs((current) => [...current, tab]); setActiveId(tab.id); }
    setMenuOpen(false);
  }

  function closeTab(id: string) {
    const remaining = tabs.filter((tab) => tab.id !== id);
    if (!remaining.length) remaining.push(makeTab("terminal", "terminal-main"));
    if (activeId === id) setActiveId(remaining[Math.max(0, tabs.findIndex((tab) => tab.id === id) - 1)]?.id ?? remaining[0].id);
    setTabs(remaining);
    setDrafts((current) => { const next = { ...current }; delete next[id]; return next; });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim()) return;
    const raw = input;
    setDrafts((current) => ({ ...current, [activeId]: "" }));
    const result = runCommand(raw);
    if (result[0]?.text === "__CLEAR__") {
      setTabs((current) => current.map((tab) => tab.id === activeId ? { ...tab, lines: [] } : tab)); return;
    }
    setTabs((current) => current.map((tab) => tab.id === activeId ? { ...tab, lines: [...tab.lines, ...result] } : tab));
    const cmd = raw.trim().toLowerCase();
    if (cmd === "resume" || cmd === "contact") openTab(cmd);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setDrafts((current) => ({ ...current, [activeId]: "" })); setMenuOpen(false); }
    if (event.key === "Tab") { event.preventDefault(); setDrafts((current) => ({ ...current, [activeId]: current[activeId] ? `${current[activeId]} ` : "help" })); }
  }

  const isTerminal = activeTab.kind === "terminal";

  return <div className="scene">
    <div className="scene-grid" aria-hidden="true" />
    <section id="home" className="workbench" aria-label="Personal archive terminal">
      <div className="monitor">
        <div className="screen-bezel">
          <div className="screen">
            <div className="screen-glass" aria-hidden="true" />
            <>
              <nav className="tab-bar" aria-label="Open terminals">
                <div className="tab-list">{tabs.map((tab) => <div key={tab.id} className={`tab ${tab.id === activeId ? "active" : ""}`}>
                  <button className="tab-select" onClick={() => setActiveId(tab.id)} aria-current={tab.id === activeId ? "page" : undefined}><Icon name={tab.kind === "terminal" ? "terminal" : "file"} /><span>{tab.title}</span></button>{tabs.length > 1 && <button type="button" className="tab-close" aria-label={`Close ${tab.title}`} onClick={() => closeTab(tab.id)}><Icon name="close" /></button>}
                </div>)}</div>
                <div className="add-wrap"><button className={`add-tab ${menuOpen ? "selected" : ""}`} aria-label="Open a new tab" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><Icon name="plus" /></button>
                  {menuOpen && <div className="add-menu"><div className="menu-heading">OPEN A FILE</div>{(["resume", "contact", "about"] as const).map((kind) => <button key={kind} onClick={() => openTab(kind)}><Icon name="file" /><span>/{kind}.txt</span><span className="menu-arrow">↗</span></button>)}<div className="menu-foot">A NEW WINDOW INTO THE ARCHIVE</div></div>}
                </div>
                <div className="tab-spacer" />
              </nav>
              <div className={`terminal-body ${isTerminal ? "" : "file-view"}`} ref={outputRef} onClick={() => inputRef.current?.focus()}>
                {activeTab.kind === "terminal" ? <div className="output-lines" aria-live="polite">{activeTab.lines.map((line, index) => <div className={`output-line ${line.kind ?? ""}`} key={`${index}-${line.text}`}>{line.text || "\u00a0"}</div>)}
                  <form className="command-form" onSubmit={submit}><label htmlFor="terminal-input" className="prompt">visitor@JitNath:~$</label><input id="terminal-input" ref={inputRef} value={input} onChange={(event) => setDrafts((current) => ({ ...current, [activeId]: event.target.value }))} onKeyDown={handleKey} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="Enter a terminal command" /></form>
                </div> : <article className="file-content"><div className="file-eyebrow"><span>{sections[activeTab.kind].eyebrow}</span><span>READ ONLY <i>·</i> UTF-8</span></div><h1>{sections[activeTab.kind].title}</h1><div className="file-rule" />{sections[activeTab.kind].lines.map((line, index) => <p key={index} className={line === "" ? "file-space" : /^(PROFILE|SELECTED EXPERIENCE|TOOLS|OPEN CHANNELS)$/.test(line) ? "file-section" : ""}>{line || "\u00a0"}</p>)}</article>}
              </div>
            </>
          </div>
        </div>
      </div>
    </section>
  </div>;
}
