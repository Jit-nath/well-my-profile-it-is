"use client";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import copy from "../../content/site-copy.json";

type TabKind = "terminal" | "resume" | "contact" | "about";
type Line = { text: string; kind?: "command" | "muted" | "accent" | "error" | "success" | "headline" | "log-entry" | "log-entry error" | "log-entry muted" };
type Tab = { id: string; title: string; kind: TabKind; lines: Line[] };

type LogRecord = { time: string; level: string; service: string; message: string };
type LogFile = { path: string; records: LogRecord[] };
type ProfileSection = { eyebrow: string; title: string; lines: string[] };
const logFiles: LogFile[] = copy.logFiles;
const sectionHeaders = new Set<string>(copy.profile.sectionHeaders);
const asciiHeading = Array.from({ length: 5 }, (_, row) =>
  copy.welcome.artWords.map((word) => [...word].map((letter) => copy.welcome.glyphs[letter as keyof typeof copy.welcome.glyphs][row]).join(" ")).join(copy.welcome.artGap),
);
const welcome: Line[] = [
  ...asciiHeading.map((text) => ({ text, kind: "headline" as const })),
  { text: "" },
  { text: copy.welcome.intro, kind: "success" },
  { text: "" },
];

function formatRecords(files: LogFile[]): Line[] {
  return files.flatMap(({ records }) => records.map((record) => ({
    text: `${record.time}  ${record.level.padEnd(5)}  ${record.service.padEnd(12)}  ${record.message.replace(/\s*\n\s*/g, " · ")}`,
    kind: record.level === "ERROR" ? "log-entry error" as const : record.level === "WARN" ? "log-entry muted" as const : "log-entry" as const,
  })));
}

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function makeTab(kind: TabKind, id = `${kind}-${Date.now()}`): Tab {
  if (kind === "terminal") return { id, title: copy.terminal.tabTitles.terminal, kind, lines: [...welcome, ...runCommand(copy.terminal.startupCommand)] };
  return { id, title: copy.terminal.tabTitles[kind], kind, lines: [] };
}

function runCommand(raw: string): Line[] {
  const trimmed = raw.trim();
  const [command = "", ...args] = trimmed.split(/\s+/);
  const normalized = command.toLowerCase();
  const cmdLine: Line = { text: `${copy.terminal.prompt} ${trimmed}`, kind: "command" };
  if (!trimmed) return [];
  let result: Line[];
  if (normalized === "help") result = copy.commands.help.map((text) => ({ text, kind: "muted" }));
  else if ((normalized === "view" && args[0]?.toLowerCase() === "log") || normalized === "log") result = formatRecords(logFiles);
  else if (normalized === "grep") {
    const searchSource = trimmed.replace(/^grep\s+/i, "").trim();
    const fileToken = args.at(-1);
    const fileArg = fileToken?.toLowerCase();
    const selectedFiles = fileArg ? logFiles.filter(({ path }) => path.endsWith(fileArg)) : [];
    const hasFileArg = selectedFiles.length > 0;
    const needleSource = hasFileArg ? searchSource.slice(0, searchSource.toLowerCase().lastIndexOf(fileToken!.toLowerCase())).trim() : searchSource;
    const needle = needleSource.replace(/^(['"])(.*)\1$/, "$2").trim();
    if (!needle) result = [{ text: copy.commands.grepUsage, kind: "error" }];
    else if (fileArg?.endsWith(".log") && !hasFileArg) result = [{ text: fill(copy.commands.grepNotFound, { file: fileToken ?? "" }), kind: "error" }];
    else {
      const filesToSearch = hasFileArg ? selectedFiles : logFiles;
      const matches = filesToSearch.flatMap((file) => [{ ...file, records: file.records.filter((record) => `${record.time} ${record.level} ${record.service} ${record.message}`.toLowerCase().includes(needle.toLowerCase())) }]).filter((file) => file.records.length);
      const count = matches.reduce((total, file) => total + file.records.length, 0);
      result = count ? [{ text: fill(copy.commands.grepFound, { count: String(count), needle }), kind: "muted" }, ...formatRecords(matches)] : [{ text: fill(copy.commands.grepNoMatches, { needle }), kind: "muted" }];
    }
  } else if (normalized === "clear" || normalized === "cls") return [{ text: "__CLEAR__" }];
  else if (normalized === "ls") result = logFiles.map(({ path }) => ({ text: path, kind: "accent" }));
  else if (normalized === "whoami") result = [{ text: copy.commands.whoami, kind: "success" }];
  else if (normalized === "about") result = copy.profile.sections.about.lines.map((text) => ({ text }));
  else if (normalized === "resume" || normalized === "contact") result = [{ text: fill(copy.commands.openTab, { tab: copy.terminal.tabTitles[normalized] }), kind: "success" }];
  else if (normalized === "version") result = [{ text: copy.commands.version, kind: "muted" }];
  else result = [{ text: fill(copy.commands.unknown, { command }), kind: "error" }];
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
  const activeSection: ProfileSection | null = activeTab.kind === "terminal" ? null : copy.profile.sections[activeTab.kind];

  return <div className="scene">
    <div className="scene-grid" aria-hidden="true" />
    <section id="home" className="workbench" aria-label={copy.terminal.pageLabel}>
      <div className="monitor">
        <div className="screen-bezel">
          <div className="screen">
            <div className="screen-glass" aria-hidden="true" />
            <>
              <nav className="tab-bar" aria-label={copy.terminal.tabsLabel}>
                <div className="tab-list">{tabs.map((tab) => <div key={tab.id} className={`tab ${tab.id === activeId ? "active" : ""}`}>
                  <button className="tab-select" onClick={() => setActiveId(tab.id)} aria-current={tab.id === activeId ? "page" : undefined}><Icon name={tab.kind === "terminal" ? "terminal" : "file"} /><span>{tab.title}</span></button>{tabs.length > 1 && <button type="button" className="tab-close" aria-label={fill(copy.terminal.closeTabLabel, { tab: tab.title })} onClick={() => closeTab(tab.id)}><Icon name="close" /></button>}
                </div>)}</div>
                <div className="add-wrap"><button className={`add-tab ${menuOpen ? "selected" : ""}`} aria-label={copy.terminal.newTabLabel} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><Icon name="plus" /></button>
                  {menuOpen && <div className="add-menu"><div className="menu-heading">{copy.terminal.menu.openFile}</div>{(["resume", "contact", "about"] as const).map((kind) => <button key={kind} onClick={() => openTab(kind)}><Icon name="file" /><span>{copy.terminal.tabTitles[kind]}</span><span className="menu-arrow">↗</span></button>)}<div className="menu-foot">{copy.terminal.menu.footer}</div></div>}
                </div>
                <div className="tab-spacer" />
              </nav>
              <div className={`terminal-body ${isTerminal ? "" : "file-view"}`} ref={outputRef} onClick={() => inputRef.current?.focus()}>
                {activeTab.kind === "terminal" ? <div className="output-lines" aria-live="polite">{activeTab.lines.map((line, index) => <div className={`output-line ${line.kind ?? ""}`} key={`${index}-${line.text}`}>{line.text || "\u00a0"}</div>)}
                  <form className="command-form" onSubmit={submit}><label htmlFor="terminal-input" className="prompt">{copy.terminal.prompt}</label><input id="terminal-input" ref={inputRef} value={input} placeholder={copy.terminal.inputPlaceholder} onChange={(event) => setDrafts((current) => ({ ...current, [activeId]: event.target.value }))} onKeyDown={handleKey} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label={copy.terminal.inputLabel} /></form>
                </div> : activeSection && <article className="file-content"><div className="file-eyebrow"><span>{activeSection.eyebrow}</span><span>{copy.fileViewer.readOnly} <i>·</i> {copy.fileViewer.encoding}</span></div><h1>{activeSection.title}</h1><div className="file-rule" />{activeSection.lines.map((line, index) => <p key={index} className={line === "" ? "file-space" : sectionHeaders.has(line) ? "file-section" : ""}>{line || "\u00a0"}</p>)}</article>}
              </div>
            </>
          </div>
        </div>
      </div>
    </section>
  </div>;
}
