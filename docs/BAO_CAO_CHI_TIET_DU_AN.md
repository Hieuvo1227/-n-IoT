# SAMS (Smart Access Management System) Detailed Project Report

The SAMS project has finalized its core development phases and is currently in its deployment and final optimization stage. Below are the latest updates on features, functionalities, and low-level technical integrations.

---

## 1. IMPLEMENTED FUNCTIONALITY

### ⚙️ Core Infrastructure & Security
- **[COMPLETED] Lost Card Reporting:** Automatic and immediate revocation of access tokens and credentials the moment an employee reports a lost card on the portal.
- **[COMPLETED] Password Reset Flow:** Highly secure via SMTP email using NodeMailer with single-use, time-bound recovery tokens.
- **[COMPLETED] Zero-Trust Access Checks:** Every physical access request (QR or RFID) hits the database in real-time, instantly blocking users who are inactive or suspended regardless of token validity.

### 🏢 SysAdmin/HR Management Modules
- **[COMPLETED] Advanced Analytics Dashboard:** High-level metrics showing active personnel, total distributed RFID cards, and graphical access frequencies mapped across departments.
- **[COMPLETED] Bulk Data Import (CSV):** Engineered with "Partial Failure Logic" to keep importing valid accounts even if intermediate rows fail constraints. All faults are specifically pointed out in an error log.
- **[COMPLETED] Timesheet/Payroll Integration (T&A):** Cleanest extraction points for first-in and last-out logs to be pushed directly into external ERP systems.
- **[COMPLETED] Unified Navigation System:** Replaced fragmented navigational layouts with centralized sidebars and command headers serving all user types. 
- **[COMPLETED] Global Localization & Typography:** Complete transition to the "Be Vietnam Pro" font system accompanied by dynamic English/Vietnamese language switching.

### 👮 Security / End-User Portals
- **[COMPLETED] Live Access Telemetry Monitor:** Sub-100-millisecond WebSocket integration rendering the access feed as it happens, displaying the user avatar immediately to assist physical guards.
- **[NEW] Long-Duration QR Matrix:** The system generates QR codes that hold validity states over hours (e.g. 2-4 hours) for specialized contracted work outside standard office parameters.
- **[COMPLETED] Manual Door Override:** Emergency/Remote door release via the security dashboard. 
- **[COMPLETED] Comprehensive Self-Service Portal:** Authorized accounts handle their own structural identity like profile avatars, language settings, and password updates without IT overhead.

### 🔌 Edge Hardware (IoT) Firmware
- **[NEW] Scalable ESP32 Codebase (C++):** Complete rewrite in clean C++ offering over-the-air lockdown, forced reboot signals from the central API, and strict 60s heartbeats preventing silent hardware deaths.

---

## 2. API ENDPOINTS (Reference Table)

| Module / Domain | Core Endpoints | Purpose | Methods Allowed |
| :--- | :--- | :--- | :--- |
| **Auth** | `/api/auth/login`, `/api/auth/refresh`, `/api/auth/reset-password` | Manages authentication, token generation, and account recovery. | POST |
| **Users** | `/api/users`, `/api/users/:id`, `/api/users/import` | Central CRUD for user identities, roles, and CSV bulk creation. | GET, POST, PATCH, DELETE |
| **Departments** | `/api/departments`, `/api/departments/:id` | Organizational structure configuration. | GET, POST, PATCH, DELETE |
| **Hardware Devices** | `/api/devices`, `/api/devices/:id/reboot` | Managing node registrations and pushing control instructions. | GET, POST, PATCH, DELETE |
| **Audit Logs** | `/api/audit`, `/api/access-logs` | Fetching historical system data and building access telemetry queries. | GET |
| **Settings / RBAC** | `/api/settings`, `/api/roles`, `/api/access-rules` | Establishing system-wide defaults and strict granular access matrices. | GET, POST, PATCH |
| **Security/Alerts** | `/api/alerts`, `/api/alerts/:id/resolve` | Security incidents raised by failed access or manual triggers. | GET, PATCH |

---

## 3. CORE PROCESSING WORKFLOWS

### 3.1 CSV Import Lifecycle
This diagram details the robust processing loop behind the HR personnel import feature, implementing graceful failovers.

```mermaid
flowchart TD
    A[HR Admin Uploads CSV] --> B[Frontend Next.js: Basic Format Validation]
    B --> C[POST /api/users/import]
    C --> D{NestJS ValidationPipe}
    D -- Invalid Data --> E[Return HTTP 400 with Errors]
    D -- Valid Data --> F[Check for Duplicates in PostgreSQL]
    F --> G[Hash Default Passwords (Bcrypt)]
    G --> H[Bulk Insert to PostgreSQL]
    H --> I[Save Action to MongoDB Audit Log]
    I --> J[Return Success Summary to Frontend]
```

### 3.2 Real-time Live Monitor Architecture
The SAMS ecosystem relies heavily on separating concerns. The access validation happens first to pop the door physically, and background UI logs happen independently.

```mermaid
sequenceDiagram
    participant HW as ESP32 (Hardware)
    participant MQ as EMQX Broker
    participant BE as NestJS Backend
    participant DB as PostgreSQL
    participant FE as Next.js (Live Monitor)

    HW->>MQ: Publish JSON (UID, MAC) to sams/door/request/{mac}
    MQ->>BE: onMessage() triggered
    BE->>DB: Verify Device MAC & User UID
    DB-->>BE: Access Rules Checked (Time/Zone)
    
    par Hardware Response Loop
        BE->>MQ: Publish GRANTED/DENIED to sams/door/response/{mac}
        MQ->>HW: Trigger Relay & Buzzer
    and UI Real-time Loop
        BE->>DB: Write to Access_Logs
        BE->>FE: Socket.io emit('live-device-request', payload)
        FE->>FE: Update UI Live Monitor & Play Alert Sound
    end
```

---

## 4. NEXT STEPS (Technical Debt Resolved)
- **[SOLVED] Missing Environment Variables:** Centralized configurations removing all hardcoded credentials globally.
- **[SOLVED] Stale Type Structures:** Audited all entity representations establishing strict `class-validator` limits matching frontend shapes.
- **[SOLVED] Memory Exhaustion Queries:** Added strict indexing and array projections to paginated tables reducing RAM consumption by immense datasets.

The physical integration tests continue, validating the software integrity as we approach staging.