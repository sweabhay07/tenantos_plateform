# TenantOS Platform

Multi-tenant B2B SaaS platform featuring wildcard subdomain routing, tenant-isolated backend resolution, and workspace-specific authentication UI.

## Week 1 Completed Deliverables
- Tenant Registry (backend/src/models/Tenant.js): Stores tenant metadata (subdomain, name, dbUri, isActive) in MongoDB.
- Tenant Resolution Middleware (backend/src/middleware/resolveTenant.js): Resolves active tenants dynamically via Host wildcard subdomains or x-tenant-subdomain headers.
- Tenant APIs (backend/src/routes/tenantRoutes.js): POST /api/tenants/seed and GET /api/tenants/current.
- Wildcard Frontend (frontend/src): Extracts subdomains via getSubdomain.js, renders workspace-specific login screens (TenantLogin.jsx), and handles invalid subdomains (UnknownTenant.jsx).

## Local Setup & Wildcard Testing
1. Backend: cd backend && npm install && node src/server.js
2. Seed Tenants: curl -X POST http://localhost:3000/api/tenants/seed
3. Frontend: cd frontend && npm install && npm run dev
4. Open [http://company-a.localhost:5173](http://company-a.localhost:5173) and [http://company-b.localhost:5173](http://company-b.localhost:5173) in your browser.
