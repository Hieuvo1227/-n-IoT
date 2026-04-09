# APPENDIX D: Main System Source Code

## Minh chứng mã nguồn IoT / Backend — Hệ thống SAMS

---

## D.1. Firmware IoT — ESP32 (`firmware/src/main.cpp`)

> **Phiên bản:** 2.1 (Production Ready)
> **Nền tảng:** ESP32 Dev Module | PlatformIO + Arduino Framework
> **Ngôn ngữ:** C++ (Arduino)

### D.1.1. Thông tin phần cứng tích hợp

| Module | Chức năng | GPIO | Giao tiếp |
|--------|-----------|------|-----------|
| **RFID RC522** | Đọc thẻ từ RFID | SDA:5, RST:15, SCK:18, MISO:19, MOSI:21 | SPI |
| **OLED SSD1306** | Hiển thị trạng thái (128×64px) | SDA:4, SCL:22 | I2C (0x3C) |
| **Relay** | Điều khiển khóa điện tử | GPIO 27 | Digital OUT |
| **Buzzer** | Phản hồi âm thanh | GPIO 26 | Digital OUT |
| **Nút Reset** | Factory reset (giữ khi bật nguồn) | GPIO 0 | Input PULLUP |

### D.1.2. Thư viện sử dụng (`platformio.ini`)

```ini
lib_deps =
    knolleary/PubSubClient           @ ^2.8       ; MQTT Client
    bblanchon/ArduinoJson            @ ^7.0.4     ; JSON parsing
    miguelbalboa/MFRC522             @ ^1.4.11    ; RFID RC522
    adafruit/Adafruit SSD1306        @ ^2.5.10    ; OLED Display
    adafruit/Adafruit GFX Library    @ ^1.11.9    ; Graphics Library
    tzapu/WiFiManager                @ ^2.0.17    ; WiFi Config Portal
```

### D.1.3. Mã nguồn chính — `main.cpp`

```cpp
/**
 * @file main.cpp
 * @brief SAMS – Smart Access Management System | Firmware Node ESP32
 * @version 2.1 (Production Ready)
 *
 * === MQTT TOPICS ===
 *  PUB: sams/door/request/{MAC}      → Gửi UID khi quẹt thẻ
 *  PUB: sams/door/heartbeat/{MAC}    → Gửi trạng thái định kỳ (60s)
 *  SUB: sams/door/response/{MAC}     → Nhận kết quả GRANTED/DENIED
 *  SUB: sams/system/broadcast        → Nhận lệnh LOCKDOWN/UNLOCK_ALL/NORMAL
 */

#include <FS.h>
#include <SPIFFS.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Preferences.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <WiFiManager.h>

// ================= 1. CẤU HÌNH PINOUT =================
#define RC522_SDA_PIN   5
#define RC522_RST_PIN  15
#define RC522_SCK_PIN  18
#define RC522_MISO_PIN 19
#define RC522_MOSI_PIN 21

#define OLED_SDA_PIN    4
#define OLED_SCL_PIN   22
#define SCREEN_WIDTH  128
#define SCREEN_HEIGHT  64
#define SCREEN_ADDRESS 0x3C

#define RELAY_PIN   27
#define BUZZER_PIN  26
#define TRIGGER_PIN  0

// ================= 2. BIẾN TOÀN CỤC =================
char mqtt_server[40] = "192.168.1.185";
char mqtt_port[6]    = "1883";
char mqtt_user[32]   = "sams_node";
char mqtt_pass[32]   = "wEK9A_RWwSqejpz76qhf-w";

String mac_address     = "";
String topic_request   = "";
String topic_response  = "";
String topic_heartbeat = "";
String topic_broadcast = "sams/system/broadcast";

unsigned long lastCheckinTime   = 0;
unsigned long lastHeartbeatTime = 0;
const int CHECKIN_DELAY   = 3000;  // 3s chống spam
const int HEARTBEAT_DELAY = 60000; // 60s gửi heartbeat

bool isLockdown = false;
bool shouldSaveConfig = false;

MFRC522 rfid(RC522_SDA_PIN, RC522_RST_PIN);
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
WiFiClient espClient;
PubSubClient mqttClient(espClient);

// ================= 3. QUẢN LÝ DỮ LIỆU (SPIFFS) =================
void loadConfig() {
  if (SPIFFS.begin(true)) {
    if (SPIFFS.exists("/mqtt_config.json")) {
      File configFile = SPIFFS.open("/mqtt_config.json", "r");
      if (configFile) {
        JsonDocument doc;
        DeserializationError error = deserializeJson(doc, configFile);
        if (!error) {
          strcpy(mqtt_server, doc["mqtt_server"] | mqtt_server);
          strcpy(mqtt_port,   doc["mqtt_port"]   | mqtt_port);
          strcpy(mqtt_user,   doc["mqtt_user"]   | mqtt_user);
          strcpy(mqtt_pass,   doc["mqtt_pass"]   | mqtt_pass);
        }
      }
      configFile.close();
    }
  }
}

void saveConfig() {
  JsonDocument doc;
  doc["mqtt_server"] = mqtt_server;
  doc["mqtt_port"]   = mqtt_port;
  doc["mqtt_user"]   = mqtt_user;
  doc["mqtt_pass"]   = mqtt_pass;

  File configFile = SPIFFS.open("/mqtt_config.json", "w");
  if (configFile) {
    serializeJson(doc, configFile);
    configFile.close();
  }
}

// ================= 4. HIỂN THỊ OLED =================
void showStatus(String line1, String line2, bool isError = false) {
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(WHITE);
  int16_t x1, y1; uint16_t w, h;
  display.getTextBounds(line1, 0, 0, &x1, &y1, &w, &h);
  display.setCursor((SCREEN_WIDTH - w) / 2, 0);
  display.println(line1);
  display.drawLine(0, 12, SCREEN_WIDTH, 12, WHITE);

  display.setTextSize(line2.length() > 12 ? 1 : 2);
  display.getTextBounds(line2, 0, 0, &x1, &y1, &w, &h);
  display.setCursor((SCREEN_WIDTH - w) / 2, 28);
  display.println(line2);
  display.display();
}

// ================= 5. MQTT CALLBACK =================
void sendHeartbeat() {
  JsonDocument doc;
  doc["mac"]       = mac_address;
  doc["uptime"]    = millis() / 1000;
  doc["free_heap"] = ESP.getFreeHeap();
  doc["rssi"]      = WiFi.RSSI();
  doc["version"]   = "2.1";

  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(topic_heartbeat.c_str(), buffer);
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String message;
  for (unsigned int i = 0; i < length; i++) message += (char)payload[i];
  
  JsonDocument doc;
  if (deserializeJson(doc, message)) return;

  if (String(topic) == topic_broadcast) {
    const char* cmd = doc["command"];
    if (String(cmd) == "LOCKDOWN") {
      isLockdown = true;
      digitalWrite(RELAY_PIN, LOW);
      showStatus("!! KHOA TANG !!", "LOCKDOWN");
    } else if (String(cmd) == "UNLOCK_ALL") {
      isLockdown = false;
      digitalWrite(RELAY_PIN, HIGH);
      showStatus("!! BAO CHAY !!", "MO CUA");
    } else if (String(cmd) == "NORMAL") {
      isLockdown = false;
      digitalWrite(RELAY_PIN, LOW);
      showStatus("SAMS v2.1", "SAN SANG");
    }
  } else if (String(topic) == topic_response) {
    const char* status = doc["status"];
    const char* name   = doc["name"]   | "UNKNOWN";
    const char* msg    = doc["message"] | "---";

    if (String(status) == "GRANTED") {
      showStatus("XAC NHAN", msg);
      digitalWrite(RELAY_PIN, HIGH);
      digitalWrite(BUZZER_PIN, HIGH); delay(100); digitalWrite(BUZZER_PIN, LOW);
      delay(3000);
      digitalWrite(RELAY_PIN, LOW);
      showStatus("SAMS v2.1", "SAN SANG");
    } else {
      showStatus("TU CHOI", msg);
      for(int i=0; i<3; i++) {
        digitalWrite(BUZZER_PIN, HIGH); delay(80);
        digitalWrite(BUZZER_PIN, LOW); delay(80);
      }
      delay(2000);
      showStatus("SAMS v2.1", "SAN SANG");
    }
  }
}

// ================= 6. SETUP =================
void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(TRIGGER_PIN, INPUT_PULLUP);
  digitalWrite(RELAY_PIN, LOW);

  // Khởi tạo OLED
  Wire.begin(OLED_SDA_PIN, OLED_SCL_PIN);
  display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS);
  showStatus("KHOI DONG", "Loading SPIFFS...");

  loadConfig();

  // Khởi tạo RFID
  SPI.begin(RC522_SCK_PIN, RC522_MISO_PIN, RC522_MOSI_PIN, RC522_SDA_PIN);
  rfid.PCD_Init();

  // WiFiManager — Cấu hình WiFi + MQTT qua Web Portal
  WiFiManager wm;
  wm.setSaveConfigCallback([]() { shouldSaveConfig = true; });
  
  WiFiManagerParameter c_server("server", "MQTT Server", mqtt_server, 40);
  WiFiManagerParameter c_port("port", "MQTT Port", mqtt_port, 6);
  WiFiManagerParameter c_user("user", "MQTT User", mqtt_user, 32);
  WiFiManagerParameter c_pass("pass", "MQTT Pass", mqtt_pass, 32);

  wm.addParameter(&c_server);
  wm.addParameter(&c_port);
  wm.addParameter(&c_user);
  wm.addParameter(&c_pass);

  // Factory Reset khi giữ nút BOOT
  if (digitalRead(TRIGGER_PIN) == LOW) {
    wm.resetSettings();
    if (SPIFFS.begin()) SPIFFS.remove("/mqtt_config.json");
    delay(1000); ESP.restart();
  }

  showStatus("WIFI", "Configure SAMS");
  if (!wm.autoConnect("SAMS_Config_Portal")) ESP.restart();

  strcpy(mqtt_server, c_server.getValue());
  strcpy(mqtt_port,   c_port.getValue());
  strcpy(mqtt_user,   c_user.getValue());
  strcpy(mqtt_pass,   c_pass.getValue());

  if (shouldSaveConfig) saveConfig();

  // Tạo MQTT Topics dựa trên MAC Address
  mac_address = WiFi.macAddress();
  mac_address.replace(":", "");
  topic_request   = "sams/door/request/" + mac_address;
  topic_response  = "sams/door/response/" + mac_address;
  topic_heartbeat = "sams/door/heartbeat/" + mac_address;

  mqttClient.setServer(mqtt_server, atoi(mqtt_port));
  mqttClient.setCallback(onMqttMessage);
}

// ================= 7. LOOP =================
void loop() {
  if (!mqttClient.connected()) {
    // Kết nối lại MQTT nếu mất kết nối
    String clientId = "SAMS_" + mac_address;
    if (mqttClient.connect(clientId.c_str(), mqtt_user, mqtt_pass)) {
      mqttClient.subscribe(topic_response.c_str());
      mqttClient.subscribe(topic_broadcast.c_str());
      mqttClient.subscribe("sams/system/vips");
      showStatus("SAMS v2.1", "OK - ONLINE");
      sendHeartbeat();
    } else {
      delay(5000); return;
    }
  }
  mqttClient.loop();

  // Heartbeat mỗi 60 giây
  if (millis() - lastHeartbeatTime > HEARTBEAT_DELAY) {
    lastHeartbeatTime = millis();
    sendHeartbeat();
  }

  // Đọc thẻ RFID
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    if (isLockdown) {
      showStatus("LOCKDOWN", "Tu choi quet", true);
      delay(2000); showStatus("!! KHOA TANG !!", "LOCKDOWN");
    } else if (millis() - lastCheckinTime > CHECKIN_DELAY) {
      lastCheckinTime = millis();
      String uid = "";
      for (byte i = 0; i < rfid.uid.size; i++) {
        uid += (rfid.uid.uidByte[i] < 0x10 ? "0" : "");
        uid += String(rfid.uid.uidByte[i], HEX);
      }
      uid.toUpperCase();

      // Gửi MQTT nếu có mạng, fallback VIP Offline Cache nếu mất mạng
      if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) {
        JsonDocument doc;
        doc["uid"] = uid;
        doc["mac"] = mac_address;
        char buffer[128];
        serializeJson(doc, buffer);
        mqttClient.publish(topic_request.c_str(), buffer);
        showStatus("PENDING", "Waiting API...");
      } else {
        // Chế độ Offline — kiểm tra VIP Cache trong Preferences (NVS)
        Preferences prefs;
        prefs.begin("sams_vips", true);
        String vipList = prefs.getString("vip_keys", "");
        prefs.end();

        if (vipList.indexOf(uid) != -1) {
          showStatus("XAC NHAN", "VIP OFFLINE");
          digitalWrite(RELAY_PIN, HIGH);
          delay(3000);
          digitalWrite(RELAY_PIN, LOW);
        } else {
          showStatus("TU CHOI", "Khong phai VIP");
          for(int i=0; i<3; i++) {
            digitalWrite(BUZZER_PIN, HIGH); delay(80);
            digitalWrite(BUZZER_PIN, LOW);  delay(80);
          }
          delay(2000);
        }
        showStatus("SAMS v2.1", "SAN SANG");
      }
    }
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
  }
}
```

---

## D.2. Backend NestJS — Cấu trúc Module

### D.2.1. Cấu trúc thư mục `backend/src/`

```
backend/src/
├── main.ts                    # Bootstrap ứng dụng + Swagger + CORS + Helmet
├── app.module.ts              # Module gốc — kết nối PostgreSQL, MongoDB, MQTT
│
├── auth/                      # Xác thực JWT, Login, Refresh Token, QR Token
├── users/                     # Quản lý nhân sự, RFID, Import CSV, Offboarding
├── devices/                   # Quản lý thiết bị IoT (ESP32), Reboot từ xa
├── zones/                     # Quản lý vùng/khu vực trong tòa nhà
├── departments/               # Quản lý phòng ban
├── roles/                     # Quản lý vai trò và phân quyền RBAC
│
├── access-control/            # Logic xác thực RFID/QR, Lockdown, MQTT Handler
├── access-rules/              # Quy tắc truy cập (Role → Zone → Thời gian)
├── access-requests/           # Yêu cầu cấp quyền truy cập mới
├── profiles/                  # Bản mẫu quyền truy cập (Access Profiles)
│
├── alerts/                    # Cảnh báo an ninh (unauthorized, tailgating)
├── security/                  # Emergency Lockdown/Lift qua MQTT broadcast
├── shifts/                    # Ca trực bảo vệ — Handover/Takeover
├── guests/                    # Quản lý khách mời, bảo lãnh truy cập
│
├── stats/                     # Thống kê Dashboard, Export CSV
├── reports/                   # Báo cáo HR (tổng hợp chấm công, export)
├── audit/                     # Nhật ký hoạt động hệ thống (Audit Trail)
├── notifications/             # Hệ thống thông báo (broadcast, department)
│
├── settings/                  # Cấu hình hệ thống, Health Check, DB Vacuum
├── live/                      # Luồng dữ liệu truy cập real-time
├── websocket/                 # WebSocket Gateway (Socket.IO)
├── mqtt/                      # MQTT Module (NestJS Microservice Transport)
│
├── cleanup/                   # Scheduled job dọn dẹp dữ liệu cũ
├── mock-data/                 # Sinh dữ liệu mẫu (Development)
├── common/                    # Guards, Filters, Decorators, Email Module
└── domain/                    # Entities và Schemas (TypeORM + Mongoose)
```

### D.2.2. Bootstrap Application (`main.ts`)

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger, ValidationPipe } from '@nestjs/common';
import * as helmet from 'helmet';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Kết nối MQTT Microservice
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.MQTT,
    options: { url: configService.get('MQTT_BROKER_URL') },
  });

  // HTTP Security Headers (Helmet)
  app.use(helmet.default({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));

  // CORS Configuration
  app.enableCors({
    origin: [frontendUrl, 'http://127.0.0.1:3000', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  app.use(cookieParser());
  app.use(require('compression')());
  app.useGlobalFilters(new HttpExceptionFilter());

  // Validation Pipe — whitelist + transform
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  app.setGlobalPrefix('api');

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('SAMS API')
    .setDescription('REST API cho hệ thống kiểm soát ra vào SAMS.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  await app.startAllMicroservices();
  await app.listen(configService.get('PORT') || 3001);
}

bootstrap();
```

### D.2.3. App Module — Kết nối đa Database (`app.module.ts`)

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),

    // Rate Limiting: 200 requests / 60 giây / IP
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 200 }]),

    // Cache in-memory: TTL 60s, max 100 entries
    CacheModule.register({ isGlobal: true, ttl: 60000, max: 100 }),

    // PostgreSQL (TypeORM) — Dữ liệu chính
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        autoLoadEntities: true,
        synchronize: process.env.DB_SYNC === 'true',
        poolSize: 50,
      }),
    }),

    // MongoDB (Mongoose) — Access Logs & Audit Trail
    MongooseModule.forRootAsync({
      useFactory: () => ({ uri: process.env.MONGODB_URI }),
    }),

    // Static Files (avatars, uploads)
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),

    // Feature Modules (26 modules)
    UsersModule, DevicesModule, RolesModule, ZonesModule,
    AccessControlModule, LiveModule, WebsocketModule, AuthModule,
    AlertsModule, AccessRulesModule, StatsModule, AuditModule,
    SecurityModule, SettingsModule, NotificationsModule,
    MockDataModule, ReportsModule, DepartmentsModule,
    EmailModule, GuestsModule, CleanupModule, ShiftsModule,
    AccessProfilesModule, AccessRequestsModule, MqttModule,
  ],
})
export class AppModule {}
```

---

## D.3. Tổng hợp công nghệ sử dụng

| Tầng | Công nghệ | Phiên bản | Vai trò |
|------|-----------|-----------|---------|
| **IoT Firmware** | PlatformIO + Arduino | ESP-IDF 6.x | Build system cho ESP32 |
| | C++ (Arduino) | — | Ngôn ngữ lập trình firmware |
| | PubSubClient | 2.8 | MQTT Client |
| | ArduinoJson | 7.0.4 | JSON serialization |
| | MFRC522 | 1.4.11 | Thư viện RFID RC522 |
| | Adafruit SSD1306 | 2.5.10 | Thư viện OLED Display |
| | WiFiManager | 2.0.17 | Web Portal cấu hình WiFi/MQTT |
| **Backend** | NestJS | 10.x | Application Framework (TypeScript) |
| | TypeORM | 0.3.x | ORM cho PostgreSQL |
| | Mongoose | 8.x | ODM cho MongoDB |
| | Passport + JWT | — | Authentication & Authorization |
| | Swagger (OpenAPI) | 7.x | API Documentation |
| | Helmet | 7.x | HTTP Security Headers |
| | Socket.IO | 4.x | WebSocket real-time |
| **Database** | PostgreSQL | 15 | RDBMS chính (Users, Devices, Rules) |
| | MongoDB | 6.x | NoSQL (Access Logs, Audit Trail) |
| **Message Broker** | EMQX | 5.3.0 | MQTT Broker cho IoT |
| **Frontend** | Next.js | 14.x | React SSR/SPA Framework |
| **Infrastructure** | Docker Compose | v2 | Container Orchestration |
