# SAMS Project Audit: Progress Report
**Date:** 2026-03-21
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

### 4. Real-time Communication & Alerts
- **WebSockets:** `AlertWebsocketGateway` broadcasts `live-access` and `security-alert` events.
- **Alerts Module:** `AlertsService` implemented for persistent incident management (CRUD, Acknowledge/Resolve).

---

## Phase 2: Implemented Features (Frontend)

The frontend is a Next.js 15+ application using the App Router.

### 1. Auth Flow & Session Management
- **Login:** Functional login page interacting with the backend API.
- **Session:** `AuthContext` manages JWT tokens in cookies and provides global user state.
- **Middleware:** Edge-level RBAC protection for `/admin` and `/security` routes.

- **Unified UI System:** Implemented `UnifiedSidebar` and `UnifiedHeader` across all portals for consistent navigation.
- **Pages (High Fidelity):** All routes (Dashboard, Users, Devices, Reports, Live Monitor, Alerts) are fully functional with premium Bizfly-inspired styling and real-time data integration.
- **Socket Client:** Robust Socket.io integration implemented to consume `live-access` and `security-alert` streams.

---

## Phase 3: Database & Infrastructure

The system uses a Polyglot Persistence strategy:
- **PostgreSQL (TypeORM):** Manages relational data:
  - `users`, `roles`, `zones`, `devices`, `credentials`, `access_rules`.
- **MongoDB (Mongoose):** Manages high-volume logging:
  - `access_logs`, `security_alerts`.
- **Infrastructure:** `docker-compose.yml` provides ready-to-use containers for both databases.

---

## Phase 4: Project Finalization
- **[COMPLETED]** Full Vietnamese Localization (100% UI and I18n translation).
- **[COMPLETED]** Global Typography update to 'Be Vietnam Pro'.
- **[COMPLETED]** Monorepo synchronization with `concurrently` and auto port cleanup.

---

## Phase 5: Technical Debt Resolution

1. **Environment Strategy:**
   - **[SOLVED]** MQTT Broker URL, Frontend URL, and DB credentials moved to `.env`.
   - **[SOLVED]** JWT Secret prioritized from environment variables.
2. **Robustness:**
   - **[SOLVED]** Implemented global Error Boundaries in React.
   - **[SOLVED]** Backend logic optimized with Projection and Parallel execution for high-traffic endpoints.
3. **Security:**
   - **[SOLVED]** CORS policies restricted to specific frontend origins.
   - **[SOLVED]** Enterprise Password Reset flow with SMTP and one-time tokens implemented.
4. **Maintenance:**
   - **[SOLVED]** Legacy components removed to reduce code bloat.
   - **[SOLVED]** Centralized monorepo scripts for unified dev/stop operations.
