# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## App: Orbit Project Management (artifacts/pm-app)

A full-stack B2B SaaS project management app for small startup teams.

### Features
- Dashboard with KPI summary, overdue tasks, and activity feed
- Projects list/detail with per-project task boards and progress tracking
- Tasks view with filters by status, priority, assignee, and project
- Team directory showing member roles and workload
- Create/update/delete for projects, tasks, and team members
- Activity logging on task status changes

### Pages
- `/` → redirects to `/dashboard`
- `/dashboard` — overview stats, overdue tasks, recent activity
- `/projects` — all projects with status filter and progress bars
- `/projects/:id` — project detail with tasks and progress
- `/tasks` — all tasks with multi-dimension filters
- `/team` — team member directory
- `/settings` — settings placeholder

### Data Model
- **members** — team members with name, email, role, avatarUrl
- **projects** — name, description, status, deadline, ownerId
- **tasks** — title, description, status, priority, deadline, projectId, assigneeId
- **activity** — audit log of task changes (status_changed, created)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Codegen Note

After running codegen, the `fix-zod-index.mjs` script automatically patches `lib/api-zod/src/index.ts` to only export from `./generated/api` (avoiding duplicate name conflicts with the TypeScript types folder).

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
