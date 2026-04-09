# SAMS Architecture Upgrade Report (MASTER ARCHITECTURE)

The SAMS project has finalized its comprehensive architectural modernization, shifting structural capabilities from fundamental control logic directly towards an Enterprise-class access environment. 

## 1. Database Architecture & Class Organization

### Polyglot Persistence Architecture
To support distinct requirements of high-integrity relational logic and massive high-velocity data dumps, the system splits into two persistence domains:

1. **PostgreSQL (Relational/Core Data):** Used for highly structured, ACID-compliant data where relationships are strict (Users, Roles, Devices, Access Rules). It ensures data integrity through foreign keys.
2. **MongoDB (NoSQL/Telemetry):** Used as a time-series and document store for high-velocity data (Audit Logs, Access Logs, MQTT Heartbeats). It prevents the relational database from locking up during massive write operations.

### Core Database Entity Mapping (PostgreSQL Class Diagram)

```mermaid
classDiagram
    class User {
        +UUID id
        +String employee_code
        +String full_name
        +UUID department_id
        +String status
    }
    class Role {
        +UUID id
        +String role_name
    }
    class Credential {
        +UUID id
        +String cred_type
        +String cred_value
        +Boolean is_active
        +UUID user_id
    }
    class AccessRule {
        +Int id
        +UUID role_id
        +Int zone_id
        +String allowed_days
        +Time start_time
        +Time end_time
    }
    
    Role "1" -- "many" User : is assigned to
    User "1" -- "many" Credential : owns
    Role "1" -- "many" AccessRule : is bound by
```
*(Note: User and Role utilize a Many-to-Many join table architecture enabling multi-role RBAC enforcement).*

---

## 2. Platform Infrastructure & Security Layers

### Backend Infrastructure
- **Edge Middleware Security:** Cross-role navigational validation occurs at the Next.js edge router layer preventing payload transmission to forbidden dashboards.
- **WebSocket Neural Stream:** Segmented room architectures (`user_${id}`) preventing unauthenticated clients from skimming Live Monitor data via raw websocket interception.
- **Enterprise Password Recovery:** Advanced NodeMailer setup dispatching heavily encrypted short-lived tokens.

### Software/Hardware Integration
- **Standardized ESP32 Pinouts:** Removing physical configuration limits by implementing unified node wirings for Door Controllers, turnstiles, and office exits.
- **Logic-Based Differentiation:** Access rules govern logic based on Device MAC mapped to specific Zones inside PostgreSQL instead of hardcoded strings in the ESP32 code.
- **Real-time Zero-Trust Analysis:** Denying access instantly for disabled accounts despite physical card presence.

### Deployment & ESP32 Initialization Guide
1. **Physical Connection:** Connect the ESP32 board to your computer via a Micro-USB or Type-C cable (ensure it supports data transfer, not just charging).
2. **Firmware Upload:** Mở Terminal tại thư mục `firmware/`, cài đặt PlatformIO nếu chưa có, và chạy lệnh nạp code: 
   ```bash
   pio run --target upload
   ```
3. **Network Configuration (WiFiManager):** 
   - Lần đầu tiên khởi động, nếu ESP32 chưa có WiFi, nó sẽ phát ra một điểm truy cập (Access Point) có tên là **`SAMS_Setup`**.
   - Dùng điện thoại/máy tính kết nối vào WiFi đó, một trang đăng nhập sẽ tự động bật lên (hoặc truy cập `192.168.4.1`).
   - Nhập tên WiFi và Mật khẩu của tòa nhà để ESP32 lưu lại và tự động kết nối vào các lần sau.
4. **Broker Connection:** Sau khi kết nối WiFi, màn hình OLED (hoặc Serial Monitor) sẽ báo kết nối tới Broker MQTT và sẵn sàng đọc thẻ.

---

## 3. Operations Portals (UI Breakdown)

### ⚙️ SysAdmin (Technical)
- **Access Matrix Engine:** Visual builder bridging Roles with specific Zones over specified allowed time ranges.
- **IoT Operational Control Center:** Dashboard visualizing alive/dead ESP32 nodes leveraging historical MongoDB heartbeat records and MQTT manual restart triggers.
- **System Audit Logs:** Silent system-wide tracking capturing every manual change to the database.

### 🏢 HR (Human Resources)
- **Emergency Revocation:** 1-Click suspension mechanisms completely disconnecting a user from the building.
- **Partial Failure CSV Onboarding:** Smart batch processing catching formatting problems while letting perfect records complete migration.
- **T&A Checkpointing:** Distilling thousands of access logs into usable "Shift Start" and "Shift End" data points for external payroll software.

### 👮 Security
- **Actionable ALERTS Engine:** Active crisis mitigation allowing security staff to assign resources and visually resolve triggered lockdown alerts.
- **Global Emergency Lockout:** Overriding the standard access matrix to enforce lockdown across all doors.
- **Remote Access Grant:** Physical door overrides directly managed from the desktop portal.

### 📱 General Employee
- **Dynamic Credential Rotation:** Using auto-rotating 30-second localized QR codes on smartphones substituting legacy plastic RFID credentials.
- **Self-Service Controls:** Changing avatars and reporting items lost directly.

---

## 4. UI Design & Localization 
Embracing a Bizfly Cloud-inspired aesthetic using Tailwind CSS.
- **Unified Navigation Systems:** Standardized vertical navigation rendering specifically allowed modules based on JWT roles.
- **Role-Based Branding:** Using logical color theories (Admin-Blue, HR-Green, Security-Red) for immediate visual confirmation of the portal context.
- **100% Vietnamese / English Localization:** Toggleable structural language files (i18n) implemented directly across React Components and backend error messages.
