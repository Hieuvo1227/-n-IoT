# SAMS System Architecture Specification

This document details the software architecture, monorepo structure, data flow, and internal integration patterns for the SAMS (Smart Access Management System) project.

---

## 1. Monorepo Project Structure
SAMS is organized as a monorepo, separating concerns logically into four primary domains to enforce clean architecture and scalability:

- **`backend/`**: NestJS application handling business logic, database communication, and acting as an MQTT & WebSocket gateway.
- **`frontend/`**: Next.js (App Router) handling the presentation layer, role-based dashboards, and client-side web socket connectivity.
- **`firmware/`**: C++ codebase for ESP32 edge devices managing RFID readers and door relays.
- **`shared/`**: Common DTOs, interfaces, and TypeScript enums shared explicitly between the backend and frontend to maintain strict type safety.

### Technology Stack Reference

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Firmware** | C++ / PlatformIO / ESP32 | RFID, relay, OLED, WiFiManager |
| **Backend** | NestJS 10 + TypeScript | API, MQTT handler, business logic |
| **SQL ORM** | TypeORM | PostgreSQL: Users, Devices, Rules |
| **NoSQL ORM** | Mongoose | MongoDB: Logs, Alerts, Audit |
| **Frontend** | Next.js 15 (App Router) | Multi-role Dashboard |
| **Data Fetching**| SWR 2 | Cache, revalidation, polling |
| **Charts** | Recharts 2 | BarChart, PieChart, AreaChart |
| **Broker** | EMQX 5.3 (Docker) | Private secure MQTT |
| **Realtime** | Socket.io 4 | Live feed, lockdown broadcast |
| **Email** | Nodemailer + Gmail SMTP | Password reset, alerts |
| **Container** | Docker Compose 3.8 | Orchestration of the entire ecosystem |

### 1.1 Backend Architecture (NestJS)
The backend follows Domain-Driven Design (DDD) principles:
- **`src/domain/entities/`**: Core TypeORM classes representing the PostgreSQL database (Users, Roles, Access Rules).
- **`src/infrastructure/`**: Handles external connections (PostgreSQL setups, MongoDB Mongoose schemas, MQTT Module, WebSocket Gateways).
- **`src/application/`**: Business logic encapsulating modules like access-control, users, alerts, and devices services.
- **`src/presentation/`**: HTTP Controllers exposing the RESTful API endpoints.

### 1.2 Frontend Architecture (Next.js 15)
The presentation layer is heavily component-driven leveraging Tailwind CSS:
- **`src/app/`**: Route groups organized by role (`(sysadmin)`, `(hr)`, `(security)`).
- **`src/components/shared/`**: Reusable atomic UI components (UnifiedSidebar, UnifiedHeader, Pagination).
- **`src/lib/`**: Contains the Axios `api-client.ts` wrapper (automatically attaching JWT cookies) and the singleton `socket-client.ts`.

#### Frontend Route Map
```mermaid
flowchart LR
    ROOT["/"] --> AUTH["login / forgot-password"]
    AUTH --> DASH["dashboard"]
    ROOT --> SYSADMIN["(sysadmin)/sysadmin/"]
    SYSADMIN --> P1["personnel • zones • nodes"]
    SYSADMIN --> P2["access-matrix • access-requests"]
    SYSADMIN --> P3["audit • departments • settings"]
```

---

## 2. Infrastructure & Communication Protocols

The SAMS Backend operates as a **Hybrid Application**, concurrently exposing a standard REST API, an MQTT microservice, and a WebSocket gateway.

### 2.1 Complete Architectural Topology
```mermaid
flowchart TD
    subgraph Hardware Layer
        RFID[RC522 RFID] -- SPI --> ESP[ESP32 MCU]
        ESP -- GPIO --> RELAY[Relay/Lock]
        ESP -- GPIO --> OLED[OLED SSD1306]
        ESP -- GPIO --> BUZ[Buzzer]
    end

    subgraph Network
        EMQX[EMQX Broker :1883 Docker]
    end

    subgraph Backend NestJS :3001
        MQTT_SVC[MqttService]
        AC_ENGINE[AccessControl RiskEngine]
        WS_GW[Socket.io Gateway]
    end

    subgraph Databases
        PG[(PostgreSQL Users/Devices/Rules)]
        MG[(MongoDB Logs/Alerts/Audit)]
    end

    subgraph Frontend Next.js :3000
        SYS_P[SysAdmin Pages]
        SEC_P[Security Pages]
        HR_P[HR Pages]
    end

    ESP -- "pub: sams/door/request/{mac}" --> EMQX
    EMQX -- "sub: sams/door/response/{mac}" --> ESP
    
    EMQX -- "sub: sams/door/request/#" --> MQTT_SVC
    MQTT_SVC --> AC_ENGINE
    
    AC_ENGINE --> PG
    AC_ENGINE --> MG
    AC_ENGINE --> WS_GW
    
    WS_GW -- "Socket.io" --> SYS_P
    WS_GW -- "Socket.io" --> SEC_P
    
    SYS_P <-->|REST + JWT| AC_ENGINE
    SEC_P <-->|REST + JWT| AC_ENGINE
    HR_P  <-->|REST + JWT| AC_ENGINE
```

### 2.2 The Data/Action Flow
1. **IoT Edge -> Broker:** The ESP32 reader scans an RFID tag and publishes an MQTT payload containing the MAC address and Tag UID to `sams/door/request`.
2. **Broker -> Backend:** The NestJS MQTT microservice subscribes to the broker and triggers the `AccessControlService`.
3. **Backend -> Database:** NestJS verifies the hardware MAC and User UID against the **PostgreSQL** access matrices (Time Rules, Zone Assignments). It concurrently writes an audit log/telemetry to **MongoDB** (to prevent I/O locking on the core SQL database).
4. **Backend -> IoT Edge:** NestJS publishes an `OPEN` or `DENY` command back through MQTT to `sams/door/response/<MAC>`.
5. **Backend -> Frontend:** Simultaneously, NestJS pushes the access log via the WebSocket gateway `broadcastLiveAccess()` event.
6. **Frontend -> User:** The Next.js dashboard receives the Socket.io event and updates the Live Monitor feed instantly.

---

## 3. Security Integration (Backend <-> Frontend)

### 3.1 Authentication Strategy
SAMS utilizes **JWT (JSON Web Tokens)** stored securely in HTTP-Only client cookies.
1. User authenticates via `/api/auth/login`.
2. Backend returns an `access_token`.
3. The frontend `api-client.ts` automatically attaches the generic token to `Authorization: Bearer <token>` for all subsequent REST requests.
4. The React `AuthContext` decodes the token strictly for rendering logic (extracting `role_names` and `full_name`).

### 3.2 Authorization & Route Protection
- **Frontend (Edge Middleware):** Next.js middleware inherently checks for the presence of the authentication cookie. It natively shields administrative routes from unauthorized role payloads (e.g., stopping an `HR` user from accessing the `/sysadmin` routes).
- **Backend (Deep Security):** Decorators firmly lock down backend endpoints.
  - `@UseGuards(JwtAuthGuard, RolesGuard)`: Ensures valid authentication.
  - `@Roles(Role.SYSADMIN, Role.SECURITY)`: The custom RBAC matrix validates the array of roles against the user's database footprint, rejecting bad actors with `403 Forbidden`.

### 3.3 Dynamic Layouts
The UI employs a `UnifiedSidebar` component which dynamically populates navigation items conditionally based on the user's evaluated roles, preventing UI clutter and maintaining the principle of least privilege.
