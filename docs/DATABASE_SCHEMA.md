# SAMS Database Schema & ERD Architecture

The SAMS project leverages a **Polyglot Persistence Layer**, separating relational constraints (SQL) from high-velocity telemetry documents (NoSQL). This document provides the authoritative blueprint for both database engines.

---

## 1. Core Relational Database (PostgreSQL)

PostgreSQL is strictly utilized for the system's absolute truth regarding structural administration. It relies on rigid constraints, Foreign Keys (FK), and ACID compliance to guarantee data integrity across Users, Zones, and Access Rules.

### 1.1 SQL Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    DEPARTMENT ||--o{ USER : "employs"
    USER ||--o{ USER_ROLE : "assigned"
    ROLE ||--o{ USER_ROLE : "belongs"
    USER ||--o{ CREDENTIAL : "owns"
    ZONE ||--o{ DEVICE : "contains"
    ROLE ||--o{ ACCESS_RULE : "restricted by"
    ZONE ||--o{ ACCESS_RULE : "restricted by"

    DEPARTMENT {
        UUID id PK
        string name
        string description
    }
    USER {
        UUID id PK
        string employee_code
        string full_name
        string email
        UUID department_id FK
        string status
    }
    ROLE {
        UUID id PK
        string role_name
        string description
    }
    USER_ROLE {
        UUID user_id FK
        UUID role_id FK
    }
    CREDENTIAL {
        UUID id PK
        string cred_type
        string cred_value
        boolean is_active
        UUID user_id FK
    }
    ZONE {
        int id PK
        string name
        string description
    }
    DEVICE {
        UUID id PK
        string mac_address
        string name
        int zone_id FK
        string status
    }
    ACCESS_RULE {
        int id PK
        UUID role_id FK
        int zone_id FK
        string allowed_days
        time start_time
        time end_time
    }
```

### 1.2 PostgreSQL Table Specifications

#### A. Users & Organization
| Table Name | Primary Key (PK) | Foreign Key (FK) | Core Constraints & Details |
| :--- | :--- | :--- | :--- |
| **`department`** | `id` (UUID) | - | Defines organizational structure. Cannot be deleted if users are attached. |
| **`user`** | `id` (UUID) | `department_id` ➔ `department.id` | The main entity. `employee_code` and `email` must be `UNIQUE`. |
| **`credential`** | `id` (UUID) | `user_id` ➔ `user.id` | Represents RFID cards or VIP QR strings. Limits 1 active credential per user. |

#### B. Access Control (Multi-Role RBAC)
| Table Name | Primary Key (PK) | Foreign Key (FK) | Core Constraints & Details |
| :--- | :--- | :--- | :--- |
| **`role`** | `id` (UUID) | - | Native roles (`SUPER_ADMIN`, `HR`, `SECURITY`, `USER`). |
| **`user_role`** | `user_id`, `role_id` (Composite PK) | `user_id` ➔ `user.id`<br>`role_id` ➔ `role.id` | Many-to-Many strict join table enforcing multi-role profiles. |
| **`access_rule`** | `id` (Int) | `role_id` ➔ `role.id`<br>`zone_id` ➔ `zone.id` | Creates the matrix allowing specific roles into specific zones during `start_time` and `end_time`. |

#### C. Hardware Deployment
| Table Name | Primary Key (PK) | Foreign Key (FK) | Core Constraints & Details |
| :--- | :--- | :--- | :--- |
| **`zone`** | `id` (Int) | - | Logical representation of physical sectors (e.g., 'Server Room'). |
| **`device`** | `id` (UUID) | `zone_id` ➔ `zone.id` | The physical ESP32 reader. `mac_address` must be `UNIQUE`. |

---

## 2. Telemetry & Log Database (MongoDB)

MongoDB acts as a NoSQL telemetry dump. High-velocity operations such as card swipes, heartbeat pings, and administrative actions are logged here instantly without locking the SQL transaction pool.

### 2.1 MongoDB Collection Schemas (BSON)

#### A. `access_logs`
Triggered identically over MQTT for every physical swipe at the door. Supports rapid geospatial indexing and statistical charts on the Frontend dashboard.

```json
{
  "_id": "ObjectId('65dcb...')",
  "user_id": "UUID (Matches Postgres User)",
  "device_mac": "AA:BB:CC:11:22:33",
  "rfid_uid": "A1B2C3D4",
  "status": "GRANTED | DENIED",
  "reason": "Out of allowed time scope" /* Only present if DENIED */,
  "risk_score": 15 /* 0-100 indicating likelihood of credential sharing */,
  "timestamp": "ISODate('2026-03-24T15:30:00Z')"
}
```

#### B. `audit_logs`
Mandatory compliance table explicitly tracking backend mutations.
```json
{
  "_id": "ObjectId('65dcc...')",
  "actor_user_id": "UUID (Admin making change)",
  "action": "CREATE_USER | UPLOAD_CSV | DELETE_DEVICE",
  "target_entity": "User | Device",
  "target_entity_id": "UUID (Of the affected entity)",
  "metadata_changes": {
    "previous_role": "USER",
    "new_role": "SECURITY"
  },
  "ip_address": "192.168.1.100",
  "timestamp": "ISODate('2026-03-24T16:00:00Z')"
}
```

#### C. `security_alerts`
Created autonomously by the NestJS Background Service if anomaly patterns are detected (e.g., 5 invalid swipes within 10 seconds).
```json
{
  "_id": "ObjectId('65dcd...')",
  "device_mac": "AA:BB:CC:11:22:33",
  "alert_type": "BRUTE_FORCE | DOOR_FORCED_OPEN",
  "severity_level": "CRITICAL | WARNING",
  "is_resolved": false,
  "resolved_by_user_id": null,
  "timestamp": "ISODate('2026-03-24T18:00:00Z')"
}
```

---

## 3. Database Indexing Strategy
To ensure maximum query performance (O(1) where possible) as tables exceed millions of rows:
- **PostgreSQL:** `B-Tree` Indexes applied fundamentally to `user.employee_code`, `device.mac_address`, and `credential.cred_value`.
- **MongoDB:** `Compound Indexes` applied to `{ device_mac: 1, timestamp: -1 }` on the `access_logs` collection to rapidly serve the SysAdmin live charts sorting by most recent activities.
