# EduCenter — Tuition Center Management System

A full-stack tuition center management system with student and teacher management, daily attendance, performance analytics with charts, AI-based risk prediction, report card generation, assignment sharing, notifications, and JWT authentication.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + Tailwind CSS + Recharts |
| Backend | Express 5 + Node.js |
| Database | PostgreSQL + Drizzle ORM |
| Auth | JWT (stored in localStorage) |
| API Contract | OpenAPI 3.1 + Orval codegen |
| Package Manager | pnpm workspaces |

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 20+ | https://nodejs.org |
| pnpm | 9+ | `npm install -g pnpm` |
| PostgreSQL | 14+ | https://www.postgresql.org/download/ |

---

## Quick Start

### 1. Create the PostgreSQL database

```bash
psql -U postgres -c "CREATE DATABASE educenter;"
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/educenter
SESSION_SECRET=any-long-random-string
JWT_SECRET=tuition-center-secret-2024
```

### 3. Install dependencies

```bash
pnpm install
```

### 4. Push the database schema

```bash
pnpm --filter @workspace/db run push
```

### 5. Seed demo data

```bash
pnpm --filter @workspace/api-server run seed
```

This creates:
- **12 students** across 5 classes
- **4 teachers** (Math, Science, English, History)
- **5 classes** with schedules
- **Attendance records** for the past 4 weeks
- **Assessments and grades**
- **Assignments and announcements**
- **Notifications**

Demo login: `admin@tuition.com` / `password123`

### 6. Start the servers

**Terminal 1 — API Server (port 8080):**
```bash
pnpm --filter @workspace/api-server run dev
```

**Terminal 2 — Frontend (port 24501):**
```bash
pnpm --filter @workspace/tuition-center run dev
```

### 7. Open the app

Visit **http://localhost:24501** and sign in with `admin@tuition.com` / `password123`

---

## Features

| Page | Description |
|------|-------------|
| Dashboard | Stats, attendance trend chart, grade distribution, top performers, at-risk students |
| Students | Grid with search, add/delete, attendance and grade badges |
| Student Detail | Profile, grade history chart, AI risk prediction, printable report card |
| Teachers | Card grid with subject, qualifications, class count |
| Classes | Card grid with teacher, schedule, student count |
| Attendance | Per-class daily marking — Present / Absent / Late / Excused |
| Assessments | Create quizzes/tests/exams, expand to enter grades per student |
| Assignments | Share homework and announcements per class |
| Notifications | Send info/warning/success/alert notifications, mark as read |
| Analytics | 12-week trend, grade distribution, top students table, at-risk student list |
| Parent Portal | Select a student to view grades, attendance, report card and AI prediction |

---

## Project Structure

```
educenter/
├── artifacts/
│   ├── api-server/        # Express API server
│   │   └── src/
│   │       ├── routes/    # Route handlers (auth, students, teachers, ...)
│   │       ├── middlewares/auth.ts   # JWT middleware
│   │       └── seed.ts    # Demo data seeder
│   └── tuition-center/    # React + Vite frontend
│       └── src/
│           ├── pages/     # All page components
│           ├── components/ # Shared UI (layout, sidebar)
│           └── contexts/  # Auth context
├── lib/
│   ├── api-spec/          # OpenAPI 3.1 spec
│   ├── api-client-react/  # Generated React Query hooks
│   └── db/                # Drizzle ORM schema + migrations
├── .env.example
├── pnpm-workspace.yaml
└── package.json
```

---

## Common Commands

```bash
# Regenerate API hooks after changing openapi.yaml
pnpm --filter @workspace/api-spec run codegen

# Push DB schema changes
pnpm --filter @workspace/db run push

# Full TypeScript typecheck
pnpm run typecheck

# Build the API server
pnpm --filter @workspace/api-server run build
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | required |
| `SESSION_SECRET` | Session signing secret | required |
| `JWT_SECRET` | JWT signing secret | `tuition-center-secret-2024` |
| `PORT` | API server port | `8080` |
