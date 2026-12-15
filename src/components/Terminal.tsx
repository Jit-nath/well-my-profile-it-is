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

type LogRecord = { time: string; level: "INFO" | "WARN" | "DEBUG" | "ERROR"; service: string; message: string };
const logFiles: { path: string; records: LogRecord[] }[] = [
  { path: "/var/log/jit/boot.log", records: [
    { time: "2026-12-15 03:41:14", level: "INFO", service: "kernel", message: "booting jit.dev v4 (final-year build), 4th year of 4" },
    { time: "2026-12-15 03:41:21", level: "INFO", service: "net", message: "listening on :443, all systems nominal" },
    { time: "2026-12-15 03:41:26", level: "WARN", service: "sleep", message: "resource below threshold, continuing anyway" },
  ]},
  { path: "/var/log/jit/whoami.log", records: [
    { time: "2026-12-15 03:41:33", level: "INFO", service: "profile", message: "name=Jit\nrole=backend engineer\nfocus=retrieval, vector search, infra" },
    { time: "2026-12-15 03:41:37", level: "INFO", service: "edu", message: "B.Tech Computer Science\nSister Nivedita University, Kolkata\n2023 to 2027\ncgpa=8.21" },
    { time: "2026-12-15 03:41:38", level: "INFO", service: "community", message: "Development Lead at LNC Network\n18-member open-source developer community" },
  ]},
  { path: "/var/log/jit/services.log", records: [
    { time: "2026-12-15 03:41:45", level: "INFO", service: "cartography", message: "semantic retrieval microservice\nstatus=shipped" },
    { time: "2026-12-15 03:41:49", level: "INFO", service: "dandeliondb", message: "embedded vector database for edge devices\naiming to be the SQLite of vector DBs\nstatus=in progress" },
    { time: "2026-12-15 03:41:51", level: "INFO", service: "c-server", message: "hand-written C++ webserver on Windows\nstatus=running" },
    { time: "2026-12-15 03:41:57", level: "DEBUG", service: "slm", message: "small language model trained from scratch on my own GPU\nloss still falling" },
    { time: "2026-12-15 03:42:01", level: "DEBUG", service: "life.ts", message: "Game of Life that reseeds itself instead of dying out\nno visual jumps" },
    { time: "2026-12-15 03:42:03", level: "ERROR", service: "langchain", message: "dependency not found\nwriting the replacement myself" },
  ]},
  { path: "/var/log/jit/hiring.log", records: [
    { time: "2026-12-15 03:42:06", level: "WARN", service: "job-search", message: "open to software engineering roles\ninterview prep: DSA, systems, backend" },
    { time: "2026-12-15 03:42:10", level: "INFO", service: "availability", message: "graduating 2027\ncan start sooner for the right team" },
    { time: "2026-12-15 03:42:15", level: "INFO", service: "contact", message: "email=you@example.com\ngithub=github.com/yourname\nlinkedin=/in/yourname" },
  ]},
];

function formatRecords(files: typeof logFiles): Line[] {
  return files.flatMap(({ path, records }) => [
    { text: `==> ${path} <==`, kind: "accent" as const },
    ...records.flatMap((record) => [
      { text: record.time },
      { text: record.level, kind: record.level === "ERROR" ? "error" as const : record.level === "WARN" ? "muted" as const : "success" as const },
      { text: record.service, kind: "accent" as const },
      ...record.message.split("\n").map((text) => ({ text })),
      { text: "" },
    ]),
  ]);
}

const welcome: Line[] = [
  ...asciiHeading.map((text) => ({ text, kind: "headline" as const })),
  { text: "" },
  { text: "I build AI backends and scalable systems. Type `help` to see what's running.", kind: "success" },
  { text: "" },
];

const help = [
  "AVAILABLE COMMANDS",
  "  help                        show this list",
  "  view log | log              read all archive logs",
  "  grep <word> [file]          search the logs",
  "  ls                          list log files",
  "  whoami                      identify the person behind the keys",
  "  about                       a little more about me",
  "  resume                      open the resume tab",
  "  contact                     open the contact tab",
  "  clear                       clear this terminal",
  "  version                     show this machine's version",
];

const sections: Record<Exclude<TabKind, "terminal">, { eyebrow: string; title: string; lines: string[] }> = {
  resume: { eyebrow: "FILE  /  resume.txt", title: "The short version", lines: [
    "JIT  /  BACKEND ENGINEER",
    "", "FOCUS", "Retrieval · vector search · infrastructure · AI backends",
    "", "EDUCATION", "B.Tech Computer Science", "Sister Nivedita University · Kolkata · 2023–2027", "CGPA 8.21",
    "", "COMMUNITY", "Development Lead · LNC Network", "Leading an 18-member open-source developer community.",
    "", "SELECTED PROJECTS", "Cartography — semantic retrieval microservice · shipped", "DandelionDB — embedded vector database for edge devices · in progress", "C++ webserver — handwritten, runs on Windows · running", "Small language model — trained from scratch on my GPU", "Game of Life — reseeds without visual jumps",
    "", "CURRENTLY", "Open to software engineering roles. Preparing DSA, systems, and backend interviews.", "Graduating in 2027; available sooner for the right team.",
  ]},
  contact: { eyebrow: "FILE  /  contact.txt", title: "Leave a signal", lines: [
    "OPEN CHANNELS", "", "EMAIL      you@example.com", "GITHUB     github.com/yourname", "LINKEDIN   linkedin.com/in/yourname", "", "Open to software engineering roles.", "Graduating in 2027; can start sooner for the right team.",
  ]},
  about: { eyebrow: "FILE  /  about.txt", title: "A person, in brief", lines: [
    "Hey, I'm Jit.", "", "I'm a backend engineer focused on retrieval, vector search, infrastructure, and AI systems.",
    "", "I lead development at LNC Network, an 18-member open-source developer community.",
    "", "I like building the underlying systems myself: from semantic retrieval and embedded vector databases to a webserver in C++ and a small language model trained on my own GPU.",
    "", "B.Tech Computer Science · Sister Nivedita University, Kolkata · 2023–2027 · CGPA 8.21",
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
  else if ((normalized === "view" && args[0]?.toLowerCase() === "log") || normalized === "log") result = formatRecords(logFiles);
  else if (normalized === "grep") {
    const searchSource = trimmed.replace(/^grep\s+/i, "").trim();
    const fileToken = args.at(-1);
    const fileArg = fileToken?.toLowerCase();
    const selectedFiles = fileArg ? logFiles.filter(({ path }) => path.endsWith(fileArg)) : [];
    const hasFileArg = selectedFiles.length > 0;
    const needleSource = hasFileArg ? searchSource.slice(0, searchSource.toLowerCase().lastIndexOf(fileToken!.toLowerCase())).trim() : searchSource;
    const needle = needleSource.replace(/^(['"])(.*)\1$/, "$2").trim();
    if (!needle) result = [{ text: "usage: grep <word>   (try: grep learning)", kind: "error" }];
    else if (fileArg?.endsWith(".log") && !hasFileArg) result = [{ text: `grep: ${fileToken} does not exist in /var/log/jit`, kind: "error" }];
    else {
      const filesToSearch = hasFileArg ? selectedFiles : logFiles;
      const matches = filesToSearch.flatMap((file) => [{ ...file, records: file.records.filter((record) => `${record.time} ${record.level} ${record.service} ${record.message}`.toLowerCase().includes(needle.toLowerCase())) }]).filter((file) => file.records.length);
      const count = matches.reduce((total, file) => total + file.records.length, 0);
      result = count ? [{ text: `Found ${count} entr${count === 1 ? "y" : "ies"} matching “${needle}”:`, kind: "muted" }, ...formatRecords(matches)] : [{ text: `No log entries matched “${needle}”.`, kind: "muted" }];
    }
  } else if (normalized === "clear" || normalized === "cls") return [{ text: "__CLEAR__" }];
  else if (normalized === "ls") result = logFiles.map(({ path }) => ({ text: path, kind: "accent" }));
  else if (normalized === "whoami") result = [{ text: "Jit — backend engineer focused on retrieval, vector search, and infrastructure.", kind: "success" }];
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
  const previousOutput = useRef({ id: activeId, count: activeTab.lines.length });

  useEffect(() => {
    const previous = previousOutput.current;
    if (previous.id === activeId && activeTab.lines.length > previous.count) {
      outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight, behavior: "smooth" });
    }
    previousOutput.current = { id: activeId, count: activeTab.lines.length };
  }, [activeId, activeTab.lines.length]);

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
