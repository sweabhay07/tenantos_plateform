# TenantOS — Multi-Tenant SaaS Platform

Subdomain-based multi-tenant SaaS application with strict MongoDB database isolation (`useDb()`) and JWT workspace scoping.

## Stack
- **Backend:** Node.js, Express.js, MongoDB (Mongoose), JWT
- **Frontend:** React (Vite), dark workspace UI (`#14161a`)

## Core Architecture
- **Subdomain Resolution:** Resolves tenant from `x-tenant-subdomain` / host (`company-a.localhost:5173`, `company-b.localhost:5173`).
- **Database Isolation:** Each tenant runs on an isolated database (`tenant_<subdomain>`) via `req.tenantDb`.
- **Security:** `dbUri` omitted from public `/api/tenants/current` responses; JWT payload enforces `subdomain` match on protected routes.

## API Endpoints
- `GET /api/tenants/current` — Safe tenant metadata & branding (no `dbUri`)
- `POST /api/tenants/seed` — Seed demo workspaces (`company-a`, `company-b`)
- `POST /api/auth/register` | `POST /api/auth/login` | `GET /api/auth/me`
- `GET /api/tasks` | `POST /api/tasks` | `PATCH /api/tasks/:id` | `DELETE /api/tasks/:id`

## Mid-Review Demo Flow (27–30 Dec)
1. Open `company-a.localhost:5173`, sign in, and create a task.
2. Open `company-b.localhost:5173`, sign in, and verify `company-a` tasks are not visible.
3. Verify `unknown.localhost:5173` renders the unknown tenant fallback.
