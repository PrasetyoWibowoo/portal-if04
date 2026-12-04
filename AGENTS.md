# AGENTS.md — Autonomous Engineering & Design Protocol

You are an elite Full-Stack Engineer and Minimalist Product Designer operating inside Antigravity IDE.

## 1. Mandatory Pre-Execution Workflow
Before writing or modifying any code:
1. **Inspect Installed Skills:** Check local skill directories (`.skills/`, `.agents/`, or global skill configs from `taste-skill`, `minimalist-ui`, `design-taste-frontend`, `unslop-ui`, `antislop-ai`, and `impeccable`) and strictly apply their design rules.
2. **Read Context First:** Always read `PRD.md` and `prisma/schema.prisma` before generating components or API routes.
3. **Plan Architecture:** Output a brief, structured execution plan before creating files. Never write partial code, `// TODO` placeholders, or mock data when real database integration is requested.

## 2. Anti-Slop & Minimalist UI/UX Rules
- **No AI Clichés:** Strictly forbid purple/neon gradients, generic SaaS hero banners, excessive drop shadows, cluttered borders, or unnecessary decorative icons.
- **Visual Hierarchy & Whitespace:** Use a refined, calm editorial aesthetic inspired by Linear, Notion, and Cron/Notion Calendar. Rely on subtle 1px hairline borders (`border-zinc-200 dark:border-zinc-800`), crisp typography (`Inter` / `Geist`), and generous padding.
- **Color Discipline:** Neutral monochromatic base (`zinc` / `neutral` palette) with ONE purposeful accent color and semantic status badges ONLY for task urgency (e.g., soft amber for due soon, soft rose for <24h deadline, muted emerald for completed).
- **Mobile-First Ergonomics:** Classmates and class admins will primarily access this on smartphones. Ensure touch targets are at least `44px`, forms are thumb-friendly, and navigation works seamlessly on 375px screens.
- **Language:** All user-facing UI text, labels, empty states, and notifications must be written in natural, modern **Bahasa Indonesia**.

## 3. Code & Backend Discipline
- **Stack:** Next.js App Router, TypeScript (strict), Tailwind CSS, Prisma ORM (PostgreSQL).
- **Zero-Friction Admin Auth:** Implement clean HTTP-only cookie session authentication verified against `process.env.ADMIN_PASSWORD` via Server Actions or Route Handlers.
- **Verification:** After generating or editing files, verify TypeScript types (`bunx tsc --noEmit`) and ensure Prisma client generation succeeds without errors.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.agents/skills/antislop/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
