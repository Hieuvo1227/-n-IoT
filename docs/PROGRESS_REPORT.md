# SAMS Project Audit: Progress Report
**Date:** 2026-03-16
**Auditor:** Senior Tech Lead (AI Assistant)

## Phase 1: Implemented Features (Backend)

The backend is built with NestJS as a **Hybrid Application** (REST + MQTT).

### 1. Authentication & Security
- **Endpoints:** `POST /api/auth/login`
- **Logic:** JWT-based authentication using `Passport` and `JwtStrategy`.
- **Encryption:** Password hashing using `bcrypt`.
- **Authorization:** `RolesGuard` and `@Roles()` decorator implemented for RBAC.
- **Seeding:** `SeedService` automatically creates default roles (ADMIN, SECURITY, USER) and an initial admin account (`admin@example.com`).

### 2. User & Role Management
- **Endpoints:** `GET/POST/PATCH/DELETE /api/users` and `/api/roles`.
- **Logic:** Full CRUD for users with role assignment and status management.

### 3. Access Control & IoT Integration
- **MQTT:** `MqttController` listens to `sams/door/request`.
- **Validation:** `AccessControlService.verifyAccess` checks device registration and user credentials (RFID UID).
- **Risk Engine:** `RiskEngineService` calculates safety scores (0-100) based on:
  - **Time Anomaly:** Outside 08:00 - 18:00 (+40).
  - **Frequency:** >3 attempts in 5 mins (+50).
  - **Zone Risk:** High-risk zones (+20).
- **Control:** Automatically publishes `OPEN` or `DENY` commands to `sams/door/response/<mac_address>`.

### 4. Real-time Communication
- **WebSockets:** `AlertWebsocketGateway` broadcasts `live-access` and `security-alert` events.

---

## Phase 2: Implemented Features (Frontend)

The frontend is a Next.js 15+ application using the App Router.

### 1. Auth Flow & Session Management
- **Login:** Functional login page interacting with the backend API.
- **Session:** `AuthContext` manages JWT tokens in cookies and provides global user state.
- **Middleware:** Edge-level RBAC protection for `/admin` and `/security` routes.

### 2. Layouts & Routing
- **Route Groups:** `(admin)` and `(guard)` layouts implemented with dedicated sidebars.
- **Pages (Skeletons):** Routes created for Dashboard, Users, Devices, Reports, Live Monitor, and Alerts.

---

## Phase 3: Database & Infrastructure

The system uses a Polyglot Persistence strategy:
- **PostgreSQL (TypeORM):** Manages relational data:
  - `users`, `roles`, `zones`, `devices`, `credentials`, `access_rules`.
- **MongoDB (Mongoose):** Manages high-volume logging:
  - `access_logs`, `security_alerts`.
- **Infrastructure:** `docker-compose.yml` provides ready-to-use containers for both databases.

---

## Phase 4: Missing or Pending Features

### 1. Backend Gaps
- **Alerts Module:** `AlertsService` intended for incident management is not yet implemented (no persistent alert CRUD).
- **Rules Module:** Complex rule management (Time-based access matrix) logic is partially coded in `RiskEngine` but missing dedicated REST management.
- **Reports:** No dedicated logic to aggregate or export logs to Excel/PDF.

### 2. Frontend Gaps
- **UI Fidelity:** Most pages in `(admin)` and `(guard)` are currently **skeletons/placeholders**. They require the "Premium UI" implementation (charts, advanced tables, live feed animations) generated in recent design steps.
- **Socket Client:** Missing a robust Socket.io client implementation to consume the backend's `live-access` events.
- **Form Validation:** Client-side validation for complex "Add User" and "Device Mapping" forms.

---

## Phase 5: Technical Debt / Suggestions

1. **Hardcoded Values:**
   - MQTT Broker URL is hardcoded in `main.ts` (`broker.emqx.io`).
   - Backend API URL is hardcoded in `api-client.ts`.
   - JWT Secret should be moved to a secure environment variable (currently uses default).
2. **Error Handling:**
   - MQTT controller has a basic try-catch but lacks sophisticated retry/offline queuing logic.
   - Frontend lacks a global Error Boundary for React components.
3. **Security:**
   - `AlertWebsocketGateway` has `cors: origin: '*''`. This should be restricted to the frontend URL in production.
   - Password reset/recovery flow is completely missing.
4. **Architecture:**
   - The user mentioned `@system_architecture.md` which is missing from the repo. Recommendation: Rename `docs/infrastructure.md` or centralize architecture docs to this name.
