# Strinteg App Portal

A sister site to strinteg.com — a dark-themed internal portal where Strinteg Corporation organizes and shares links to all engineering applications (web apps and downloadable executables), grouped by discipline.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/app-portal run dev` — run the frontend portal
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Frontend: React + Vite + Tailwind CSS (dark theme, Strinteg branding)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- File uploads: formidable (stored at `artifacts/api-server/uploads/`)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/categories.ts` — categories + subcategories tables
- `lib/db/src/schema/apps.ts` — apps table schema (references category_id FK)
- `artifacts/api-server/src/routes/apps.ts` — all app CRUD + file upload routes
- `artifacts/api-server/src/routes/categories.ts` — category/subcategory CRUD (admin writes)
- `artifacts/app-portal/src/pages/Home.tsx` — portal grouped by category → subcategory
- `artifacts/app-portal/src/pages/Admin.tsx` — admin panel (apps, categories, invite users tabs)
- `artifacts/app-portal/src/components/admin/AppFormModal.tsx` — add/edit app (category + subcategory dropdowns)
- `artifacts/app-portal/src/components/layout/Navbar.tsx` — nav with Strinteg logo
- `attached_assets/strinteg-logo.png` — Strinteg logo (used in navbar)

## Architecture decisions

- File uploads stored locally at `artifacts/api-server/uploads/` and served via `/api/uploads/<filename>` — no object storage needed for internal tool
- Multipart upload endpoint (`POST /api/apps/:id/upload`) implemented in Express with formidable, outside OpenAPI codegen (avoids File/Blob TS2308 collision)
- Categories and subcategories are stored in DB tables (dynamic), not hardcoded enums. `apps.category_id` is a FK to `categories.id`; `apps.subcategory_id` is an optional FK to `subcategories.id`.
- `GET /api/apps/by-category` returns a hierarchical structure: `[{category, subcategoryGroups: [{subcategory, apps}], apps}]` — subcategoryGroups holds apps with a subcategory; the top-level `apps` array holds apps with no subcategory.
- Auth: Replit-managed Clerk (invite-only). All `/api/apps/*` routes require a valid Clerk session. Users are managed via the Auth pane in Replit.
- The home route (`/`) shows a public landing page for unauthenticated visitors. Signed-in users are redirected to `/apps`.

## Product

- **Landing (`/`)**: Public-facing page for unauthenticated users. Explains invite-only access and has a Sign In button.
- **App directory (`/apps`)**: Protected. Browse all engineering apps grouped by 6 discipline categories. Each card shows name, description, type badge, version, and a Launch (web) or Download (executable) button.
- **Admin panel (`/admin`)**: Protected. Add, edit, delete apps. Upload executable files directly. Supports both web app URLs and file uploads for executables.
- **Sign in (`/sign-in`)**: Clerk-powered sign-in page, branded to match the dark theme. Invites-only note shown.

## User management (invite-only)

- **Domain restriction**: Only `@strinteg.com` email addresses are permitted. Enforced server-side on every API request — anyone who authenticates with a non-Strinteg email gets a 403.
- **Admin**: `michael.craig@strinteg.com` is the designated admin. Override by setting `ADMIN_EMAILS` env var (comma-separated). Admin email is checked case-insensitively.
- **Sending invites**: Admin signs in → goes to `/admin` → "Invite Users" tab → enters a `@strinteg.com` email → Clerk sends them an invite link. Recipients click the link, complete sign-up, and land in the portal.
- **Adding more admins**: Set the `ADMIN_EMAILS` env var to a comma-separated list, e.g. `michael.craig@strinteg.com,jane.doe@strinteg.com`

## Categories (seeded, now admin-managed)

The 6 initial categories are pre-seeded in the DB. Admins can add, rename, and delete categories and subcategories from the **Categories** tab in `/admin`. Example subcategory structure: "Bridge Inspection Applications" → "Texas DOT", "NCDOT".

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing `lib/api-spec/openapi.yaml`, always run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Do NOT add `multipart/form-data` endpoints to the OpenAPI spec — Orval generates `File`/`Blob` types that conflict with server-side TS. Implement file upload routes manually in Express.
- The Strinteg logo must be in `attached_assets/` (not `artifacts/`) for the `@assets` Vite alias to resolve it

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
