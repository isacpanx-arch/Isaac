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
- Projects list/detail with per-project Kanban board and progress tracking
- Tasks view with filters by status, priority, assignee, and project
- Team directory showing member roles and workload
- Shop with products, checkout (multi-step), and withdrawals
- **In-app notifications** — bell icon in header, per-member, auto-polled every 15s; triggered when tasks are assigned or status changes
- **Project subscriptions** — Subscribe/Unsubscribe button on each project detail page; subscribers receive notifications for that project
- **Admin mode** — members with `isAdmin=true` see an Admin section in the sidebar; admin page shows system-wide stats + all orders/withdrawals in tabbed table
- **User context** — header user switcher (stored in localStorage); switches the active "current user" across all features
- Activity logging on task status/priority/assignee changes

### Pages
- `/` → redirects to `/dashboard`
- `/dashboard` — overview stats, overdue tasks, recent activity
- `/projects` — all projects with status filter and progress bars
- `/projects/:id` — project detail with Kanban board, activity feed, subscribe button
- `/tasks` — all tasks with multi-dimension filters
- `/team` — team member directory
- `/settings` — settings placeholder
- `/shop` — product catalog
- `/shop/checkout/:productId` — multi-step checkout (auto-links order to current member)
- `/shop/withdraw` — withdrawal request form
- `/admin` — admin-only panel (stats + all transactions); redirects non-admins

### Data Model
- **members** — name, email, role, avatarUrl, isAdmin
- **projects** — name, description, status, deadline, ownerId
- **tasks** — title, description, status, priority, deadline, projectId, assigneeId
- **activity** — audit log of task changes
- **notifications** — per-member in-app notifications with type, isRead, relatedProjectId, relatedTaskId
- **project_subscriptions** — memberId + projectId (unique pair); enables project-scoped notifications
- **products** — shop items
- **orders** — purchase records (linked to memberId when placed via app)
- **withdrawals** — withdrawal requests (linked to memberId)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Codegen Note

After running codegen, the `fix-zod-index.mjs` script automatically patches `lib/api-zod/src/index.ts` to only export from `./generated/api` (avoiding duplicate name conflicts with the TypeScript types folder).

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Known Pre-existing Typecheck Issues

`artifacts/api-server`: `Date | null` not assignable errors in `projects.ts` and `tasks.ts` for the `deadline` field (Drizzle timestamp column vs Zod-parsed string). These are non-blocking at runtime and pre-date recent feature additions.
