# Handover: Personal Archive Terminal

## Project

This is a personal portfolio site designed as a full-page, polished vintage terminal interface. It is a fresh Next.js App Router app built with React and TypeScript. The CRT feel comes from phosphor colors, scanlines, and subtle screen glow; there is no physical monitor/device frame.

## Start here

- `src/components/Terminal.tsx` contains the command interpreter, editable sample profile/log content, tab behavior, and terminal UI.
- `src/app/globals.css` contains the visual system: dark full-page terminal, green phosphor text, scanlines, tab styling, and responsive rules.
- `src/app/page.tsx` mounts the terminal. `src/app/layout.tsx` contains document metadata and global styles.
- `package.json` contains the app scripts and pinned Next.js / React dependencies.

Run `npm install`, then `npm run dev` to start locally. Use `npm run build` to create a production build.

## Commands and behavior

Supported commands: `help`, `view log`, `log`, `grep <word>`, `ls`, `whoami`, `about`, `resume`, `contact`, `clear` (also `cls`), and `version`. This is a client-side simulated shell; it does not execute system commands. Resume, Contact, and About can also be opened as tabs with the + menu. Sessions are kept in component state while the page is open.

## Personalization

Replace the sample timeline in `lifeLog`, the welcome text, and section data in `sections` in `Terminal.tsx`. Replace `hello@example.com`, sample social links, and sample resume details with real information. Update page metadata in `src/app/layout.tsx` and the footer email link in `Terminal.tsx` as needed.

## Notes for future changes

- Keep the command parser allow-listed; commands are simulated and should never execute arbitrary shell input.
- The terminal output is intentionally in-memory; refresh resets sessions.
- Fonts currently load from Google Fonts in the CSS import. If external font requests are undesirable for deployment, bundle equivalent fonts locally and remove that import.
- The tiny ASCII welcome logo is fixed-width text. Check it at narrow viewport widths if editing it.
