# Application Shell

The Angular client uses a standalone `MainLayoutComponent` for authenticated pages and an `AuthLayoutComponent` for login and registration. The main layout provides a Material side navigation, toolbar, user identity, logout action, and a router outlet.

## Navigation and access

Navigation links are filtered by the signed-in user's role. The route configuration also applies `authGuard` to authenticated pages and `roleGuard` to role-restricted areas. Current navigation roles are:

- **ADMIN:** Dashboard, Projects, Tasks, Users, Audit
- **MANAGER:** Dashboard, Projects, Tasks
- **USER:** Dashboard, Projects, My Tasks

The route table is the source of truth for access rules. The backend also enforces authorization on protected API endpoints.

## State

`AuthStore` holds the current user, access token, loading and error state, and sidebar state. Login and registration store the returned user and token in localStorage; the store restores them when the app starts. Logout clears the local session. The sidebar can be toggled through `toggleSidebar()` or set with `setSidebarOpen()`.

The client does not currently refresh tokens. When a token expires, protected API requests return 401 and the user needs to sign in again.

## Main files

- `src/app/shared/layouts/main-layout/` — authenticated shell and role-filtered navigation
- `src/app/shared/layouts/auth-layout/` — public authentication shell
- `src/app/core/auth.store.ts` — authentication and sidebar state
- `src/app/shared/guards/` — authentication and role route guards
- `src/app/app.routes.ts` — route definitions and guard configuration
