# Handover: Personal Archive Terminal

## Project

This is a personal portfolio site designed as a full-page, polished vintage terminal interface. It is a fresh Next.js App Router app built with React and TypeScript. The CRT feel comes from phosphor colors, scanlines, and subtle screen glow; there is no physical monitor/device frame.

## Start here

- `content/site-copy.json` is the source of truth for visible website text: metadata, prompt, menu labels, ASCII glyphs, help/errors, logs, and profile sections. Edit this file to change the site's words and personal details.
- `src/components/Terminal.tsx` contains command parsing, log filtering/formatting, tab behavior, and terminal UI. It reads its copy from `content/site-copy.json`.
- `src/app/globals.css` contains the visual system: near-black full-page terminal, layered orange phosphor text, scanlines, tab styling, and responsive rules.
- `src/app/page.tsx` mounts the terminal. `src/app/layout.tsx` reads document metadata from the copy file and loads global styles.
- `package.json` contains the app scripts and pinned Next.js / React dependencies.

Run `npm install`, then `npm run dev` to start locally. Use `npm run build` to create a production build.

## Commands and behavior

Supported commands: `help`, `view log` (also runs on startup), `log`, `grep <word> [file]`, `ls`, `whoami`, `about`, `resume`, `contact`, `clear` (also `cls`), and `version`. `grep` searches the structured boot, profile, services, and hiring logs; a log filename can limit the search. This is a client-side simulated shell; it does not execute system commands. Resume, Contact, and About can also be opened as tabs with the + menu. Output and drafts are kept in component state while the page is open.

## Personalization

Edit `content/site-copy.json` to update profile details, contact links, logs, command help/responses, or page metadata. The website imports this JSON at build time, so reload the dev server/page after editing to see changes.

## Notes for future changes

- Keep the command parser allow-listed; commands are simulated and should never execute arbitrary shell input.
- The terminal output is intentionally in-memory; refresh resets sessions.
- Fonts currently load from Google Fonts in the CSS import. If external font requests are undesirable for deployment, bundle equivalent fonts locally and remove that import.
- The ASCII “Hello Visitor” banner is generated from the glyph patterns in `content/site-copy.json`. Check it at narrow viewport widths if editing the patterns or spacing.
