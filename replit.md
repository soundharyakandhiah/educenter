# EduCenter — Tuition Center Management System

A full-stack tuition center management system with student/teacher management, attendance tracking, assessment grading, AI-based performance prediction, report cards, assignments, notifications, and analytics.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/tuition-center run dev` — run the frontend (port 24501)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + Recharts + Wouter routing
- API: Express 5 with JWT authentication
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks (run codegen to regenerate)
- `lib/db/src/schema.ts` — Drizzle ORM schema
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — JWT middleware
- `artifacts/tuition-center/src/` — React frontend
  - `pages/` — all page components
  - `components/layout.tsx` — sidebar layout
  - `contexts/auth.tsx` — JWT auth context

## Architecture decisions

- JWT stored in localStorage, set via `setAuthTokenGetter` in the custom fetch layer
- All API routes protected with `requireAuth` middleware except `/api/auth/login`
- At-risk student detection uses attendance < 75% or average grade < 60% as triggers
- AI prediction is rule-based (attendance + grade thresholds) since no ML service is wired up
- Report cards are generated on-the-fly from grades + attendance data

## Product

- **Login** — JWT auth with demo credentials shown (admin@tuition.com / password123)
- **Dashboard** — stat cards, attendance trend chart, grade distribution, top performers, at-risk students
- **Students** — grid view with attendance/grade badges, add/delete, search
- **Student Detail** — full profile, grade history chart, AI prediction, report card
- **Teachers** — grid view with subject, qualifications, class count
- **Classes** — grid view with teacher, schedule, student count
- **Attendance** — per-class daily marking (present/absent/late/excused), mark-all shortcuts
- **Assessments** — create quizzes/tests/exams, expand to enter grades per student
- **Assignments & Announcements** — create/filter by type or class
- **Notifications** — send/read notifications with info/warning/success/alert types
- **Analytics** — 12-week attendance trend, grade distribution bar chart, top students table, at-risk list
- **Parent Portal** — select student → view grades, attendance calendar, assignments, AI prediction

## User preferences

- Deep navy/indigo color theme for the sidebar (#1e3a5f)
- PostgreSQL with Drizzle ORM (not MongoDB)
- JWT authentication stored in localStorage

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec changes
- Run `pnpm --filter @workspace/db run push` after any schema changes
- The API server bundles to `dist/index.mjs` via esbuild before running
- Demo seed data: 12 students, 4 teachers, 5 classes, 120 attendance records, 18 grades

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
