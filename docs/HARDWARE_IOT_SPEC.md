# SAMS Hardware & IoT Integration Specification

This document details the firmware architecture, physical GPIO wiring, and the standardized MQTT protocols enabling the ESP32 boundary edge devices to communicate with the SAMS core backend.

---

## 1. Firmware Architecture (ESP32)

The SAMS firmware relies extensively on a **Non-blocking Architecture** programmed in C++. This guarantees that the microprocessor never halts (freezes) during network reconnections, maintaining continuous physical access control functionality.
- **No `delay()` constraints**: All timing utilizes native `millis()` tracking to ensure the main execution loop remains highly responsive.
- **State Machine Paradigm**: The `DoorController` maneuvers between states (`IDLE`, `OPENING`, `DENYING`) operating the lock relay and buzzer independently of the RFID polling sensor.
- **Asynchronous Connectivity**: If the WiFi or MQTT connection drops, the system polls for reconnection in the background without disabling the RFID scanner functionality.

### 1.1 C++ Main Execution Loop
The hardware operates on a strict unblocked pipeline, actively prioritizing network stability over polling functions.

```mermaid
flowchart TD
    LOOP((loop)) --> MQTT_CHK{MQTT OK?}
    MQTT_CHK -- N --> RECONN[reconnect mqtt]
    RECONN --> LOOP
    
    MQTT_CHK -- Y --> LOCK_CHK{Lockdown Active?}
    LOCK_CHK -- Y --> SHOW_LCK[Show LOCKDOWN Reject all] --> LOOP
    
    LOCK_CHK -- N --> CARD_CHK{New Card?}
    CARD_CHK -- N --> LOOP
    
    CARD_CHK -- Y --> READ[Read UID]
    READ --> SPAM_CHK{Spam < 3s?}
    SPAM_CHK -- Y --> LOOP
    
    SPAM_CHK -- N --> PUB[Pub sams/door/request/{mac}]
    PUB --> LOOP
```

### 1.2 Global Lockdown Capability
The `DoorController` natively supports receiving "Emergency Lockdown" triggers pushed from the NestJS Backend. During this hardware state, all RFID requests are fundamentally denied locally at the firmware layer without requiring round-trip database queries (unless the credential possesses a hardware VIP bypass flag).

---

## 2. Hardware Pinout (GPIO Configurations)

The unified board layout explicitly maps the ESP32 pins to the RFID reader and actuator elements.

| Component (Hardware) | ESP32 GPIO Pin | Description / Purpose |
| :--- | :--- | :--- |
| **RFID MFRC522 (SPI)** | | |
| SDA (SS) / CS | GPIO 5 | Chip Select / Data Line |
| SCK | GPIO 18 | Serial Clock |
| MOSI | GPIO 23 | Master Out Slave In |
| MISO | GPIO 19 | Master In Slave Out |
| RST | GPIO 22 | Reset Pin |
| **Actuators & Indicators**| | |
| Door Relay | GPIO 2 | Triggers High (3.3V) to unlock mechanism. |
| Green LED | GPIO 4 | Visual success indicator. |
| Red LED | GPIO 16 | Visual failure/lockdown indicator. |
| Buzzer / Chime | GPIO 17 | Audio signaling. |

*(Note: RFID inputs execute through a debounce delay – usually 3 seconds – preventing rapid-fire message spam to the MQTT broker if a user holds their card statically against the sensor).*

---

## 3. MQTT Protocol Specifications

Data is interchanged via lightweight JSON payloads transmitted securely over an EMQX Broker utilizing specific Topic hierarchies.

### 3.1 Topic Overview

| MQTT Topic | Direction | Purpose |
| :--- | :--- | :--- |
| `sams/door/request` | ESP32 ➔ Backend | Dispatches an authorization request post-RFID scan. |
| `sams/door/response/<MAC_ADDRESS>` | Backend ➔ ESP32 | Receives specific Door `OPEN` or `DENY` signals. |
| `sams/door/heartbeat` | ESP32 ➔ Backend | Transmits an explicit "alive" ping every 60 seconds. |

### 3.2 Payload Schemas

#### A. Access Request (ESP32 to Cloud)
Triggered when an RFID card is physically placed on the scanner.
```json
{
  "mac_address": "AA:BB:CC:11:22:33",
  "rfid_uid": "A1B2C3D4"
}
```

#### B. Access Response (Cloud to ESP32)
Dispatched strictly to the specific device's MAC topic (`sams/door/response/AA:BB:CC:11:22:33`).

**Scenario 1: Granted**
```json
{
  "command": "OPEN"
}
```
*Action:* ESP32 engages the Relay (default 3 seconds), illuminates the Green LED, and pulses the Buzzer once.

**Scenario 2: Denied**
```json
{
  "command": "DENY",
  "reason": "Invalid card or restricted zone"
}
```
*Action:* ESP32 flashes the Red LED and triggers the Buzzer repeatedly (3 long warning beeps).

#### C. Health Telemetry (Heartbeat)
Background execution guaranteeing the SysAdmin dashboard realistically displays node availability.
```json
{
  "mac_address": "AA:BB:CC:11:22:33",
  "status": "ONLINE",
  "uptime_seconds": 3600
}
```
