# AdifySkills LMS — n8n AI Automation Mastery

Professional LMS for live, project-based courses. **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + MySQL**, deployed as a Node.js web app on Hostinger Business hosting.

- 25-day n8n course: lesson pages (Banao / Samjho / Practice tabs), **Class Mode** slides, quizzes, mini-games, XP and badges
- 15 practical projects, 50+ copy-ready workflow templates, nodes library, docs hub, Business Track
- Notes PDFs + 1-page cheat sheet per day, gated behind login
- Student accounts with **manual admin approval**, per-course access with optional expiry
- **Activity tracking** (page views, active time, lesson completion, quiz score, downloads)
- **Admin panel**: approvals, students, manual add, password reset, block, notes, audit log, leads + CSV, leaderboard moderation
- **Analytics**: funnel, daily active students, study minutes, day-wise completion and "stuck" days, study hours, top students
- **Multi-course** ready: default course at `/`, more courses at `/c/<slug>`
- Dark mode, Ctrl+K search, mobile-first UI

Hostinger setup (Hinglish): **[DEPLOY.md](DEPLOY.md)**

## Project structure

| Folder | What |
|---|---|
| `app/` | Next.js routes: landing, auth, dashboard, courses, account, admin, APIs, content catch-all |
| `components/`, `lib/` | UI components, auth/session, DB, access rules, stats |
| `prisma/` | `schema.prisma` + migrations (MySQL) |
| `engine/` | Course content generator (lessons, Class Mode, projects, templates…). `npm run content` renders it into `.content/<course>/` |
| `storage/<course>/` | Gated files: `pdf/` (notes, cheat sheets), `workflows/` (n8n JSON) |
| `public/` | Static assets (images, lesson CSS/JS) |
| `scripts/` | content build, PDF generator, workflow generator, link checker, migrations |

## Commands

```bash
npm install
cp .env.example .env        # DATABASE_URL, SESSION_SECRET, INSTALL_KEY
npx prisma migrate deploy   # tables
npm run dev                 # http://localhost:3000  → open /install once to create the admin
npm run build && npm start  # production

npm run check               # validate all content pages + links
npm run workflows           # regenerate n8n workflow JSON files
npm run pdf                 # regenerate notes PDFs + cheat sheets (Playwright)
npm run typecheck
```

## Editing course content

| File | What |
|---|---|
| `engine/config.js` | Brand, pricing plans, batch timings, contact |
| `engine/curriculum.js` | Modules + 25 days |
| `engine/lessons*.js`, `engine/deep*.js` | Lesson content |
| `engine/projects.js` | 15 projects |
| Admin → Courses | Price, free preview pages/files, publish, default course |

n8n is a trademark of n8n GmbH; this course is independent and not affiliated with n8n GmbH.
