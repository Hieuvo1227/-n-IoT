# 🏢 SAMS - Smart Access Management System

SAMS is an Enterprise-grade IoT access control system designed to manage smart doors, monitor security events in real-time, and administer multi-role human resources.

## 📐 Architecture Flowchart

```mermaid
graph TD
    subgraph Hardware Layer
        ESP[ESP32 / RFID RC522]
    end
    subgraph Network Layer
        EMQX((EMQX MQTT Broker))
    end
    subgraph Backend Layer
        NEST[NestJS API & Services]
    end
    subgraph Data Layer
        PG[(PostgreSQL - Core Data)]
        MG[(MongoDB - Audit Logs)]
    end
    subgraph Frontend Layer
        NEXT[Next.js Admin Portals]
    end

    ESP <-->|MQTT: sams/door/#| EMQX
    EMQX <-->|Subscribe / Publish| NEST
    NEST <-->|TypeORM| PG
    NEST <-->|Mongoose| MG
    NEST <-->|REST API + WebSocket| NEXT
```

## 🚀 Tech Stack & Latest Improvements

**Backend:** NestJS 10, TypeORM, Mongoose, Socket.io, JWT (HTTP-Only Refresh Tokens).  
**Frontend:** Next.js 15 (App Router), Tailwind CSS, SWR, Recharts.  
**IoT/Broker:** C++ (ESP32), RC522, EMQX (Zero-Trust Auth).  
**✨ Latest Updates:** Ellipsis Pagination UI, Full Multi-Role RBAC Enforcement, English/Vietnamese i18n support, and O(1) Database Query Optimization.

## 🐳 Operations & Docker Guide

Ensure Docker and Docker Compose are installed on your system.

### 1. Database Configuration & Secrets
Copy the environment template and ensure secure passwords are set before running:
```bash
cp backend/.env.example backend/.env
```
*(Never share the `.env` file publicly. If you change DB passwords, run a full build to apply).*

### 2. Initial Deployment & Start
To run all primary services (Frontend, Backend, Postgres, MongoDB, MQTT) in detached mode:
```bash
docker-compose -f docker-compose.production.yml up -d --build
```
*(Note for Windows users: If Docker Build fails with a gRPC error, run `$env:DOCKER_BUILDKIT=0; docker-compose up -d`)*

### 3. Stopping the System
- **Pause & Retain Containers:** `docker-compose stop`
- **Complete Teardown (Removes containers & networks):** `docker-compose down`

### 4. Access Portals & Seed Accounts
- **Frontend UI:** http://localhost:3000
- **Backend API Docs:** http://localhost:3001/api/docs
- **EMQX Dashboard:** http://localhost:18083

**Default Seeded Accounts:**
| Role | Email | Password | Employee Code |
| :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** | admin@example.com | admin123 | SYS001 |
| **HR Manager** | hr@example.com | hr123 | HR001 |
| **Security Guard** | guard@example.com | guard123 | SEC001 |
| **Regular User** | user@example.com | user123 | EMP001 |

### 5. Useful Management Commands
- **Follow Backend Logs:** `docker-compose logs -f backend`
- **Follow All Logs:** `docker-compose logs -f`
- **Clean unused images:** `docker image prune -f`

### 6. Persistent Data Volumes
Application data is vaulted in specific named volumes:
- `sams_postgres_data`: SQL User/Device Data.
- `sams_mongo_data`: NoSQL Audit/Access Logs.
- `sams_emqx_data`: MQTT Broker state.
- `sams_backend_uploads`: Application File uploads.

### 7. Automated Disaster Recovery (Cronjob)
SAMS provides a built-in backup script (`scripts/db-backup.sh`). To schedule an automatic nightly data dump (e.g., 3:00 AM) on Linux/Ubuntu:
1. Make script executable: `chmod +x ./scripts/db-backup.sh`
2. Open Crontab: `crontab -e`
3. Append cron task: `0 3 * * * /absolute/path/to/sams/scripts/db-backup.sh >> /var/log/sams_backup.log 2>&1`

---

## 📖 Technical Documentation

- [Detailed Project Report](docs/BAO_CAO_CHI_TIET_DU_AN.md)
- [Architecture Update Report](docs/BAO_CAO_CAP_NHAT_KIEN_TRUC.md)
- [System Architecture Specification](docs/SYSTEM_ARCHITECTURE_SPEC.md)
- [Database Schema & ERD Architecture](docs/DATABASE_SCHEMA.md)
- [Hardware & IoT Integration Specification](docs/HARDWARE_IOT_SPEC.md)
- [Progress Report Status](docs/PROGRESS_REPORT.md)
- [Project Conclusion & Roadmap](docs/SAMS_PROJECT_CONCLUSION.md)

---
*© 2026 SAMS Project - Designed for Advanced Building Security.*