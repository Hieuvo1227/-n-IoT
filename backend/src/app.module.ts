// Module gốc của SAMS backend, dùng để gom và cấu hình các module con
// và thiết lập kết nối tới PostgreSQL (TypeORM) và MongoDB (Mongoose) bằng biến môi trường.

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { CacheModule } from '@nestjs/cache-manager';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { UsersModule } from './users/users.module';
import { DevicesModule } from './devices/devices.module';
import { RolesModule } from './roles/roles.module';
import { ZonesModule } from './zones/zones.module';
import { AccessControlModule } from './access-control/access-control.module';
import { LiveModule } from './live/live.module';
import { WebsocketModule } from './websocket/websocket.module';
import { AuthModule } from './auth/auth.module';
import { AlertsModule } from './alerts/alerts.module';
import { AccessRulesModule } from './access-rules/access-rules.module';
import { StatsModule } from './stats/stats.module';
import { AuditModule } from './audit/audit.module';
import { SecurityModule } from './security/security.module';
import { SettingsModule } from './settings/settings.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MockDataModule } from './mock-data/mock-data.module';
import { ReportsModule } from './reports/reports.module';
import { DepartmentsModule } from './departments/departments.module';
import { EmailModule } from './common/email.module';
import { GuestsModule } from './guests/guests.module';
import { CleanupModule } from './cleanup/cleanup.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ShiftsModule } from './shifts/shifts.module';
import { AccessProfilesModule } from './profiles/profiles.module';
import { AccessRequestsModule } from './access-requests/access-requests.module';
import { MqttModule } from './mqtt/mqtt.module';

@Module({
  imports: [
    // Nạp biến môi trường từ file .env ở thư mục backend
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    // 🚦 Rate Limiting toàn cục: giới hạn 200 request mỗi 60 giây mỗi IP
    ThrottlerModule.forRoot([{
      ttl: 60000,  // 60 giây (ms)
      limit: 200,  // Tối đa 200 request (đủ cho dev)
    }]),
    CacheModule.register({
      isGlobal: true,
      ttl: 60000,
      max: 100,
    }),

    // Kết nối PostgreSQL qua TypeORM, sử dụng DATABASE_URL trong .env
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        autoLoadEntities: true,
        synchronize: process.env.DB_SYNC === 'true',
        logging: true,
        poolSize: 50, // Tránh cạn kiệt kết nối khi Dashboard gọi nhiều query song song
      }),
    }),

    // Kết nối MongoDB qua Mongoose, sử dụng MONGODB_URI trong .env
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI,
      }),
    }),

    // Cấu hình phục vụ file tĩnh (avatar, tài liệu) từ thư mục uploads
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),

    UsersModule,
    DevicesModule,
    RolesModule,
    ZonesModule,
    AccessControlModule,
    LiveModule,
    WebsocketModule,
    AuthModule,
    AlertsModule,
    AccessRulesModule,
    StatsModule,
    AuditModule,
    SecurityModule,
    SettingsModule,
    NotificationsModule,
    MockDataModule,
    ReportsModule,
    DepartmentsModule,
    EmailModule,
    GuestsModule,
    CleanupModule,
    ShiftsModule,
    AccessProfilesModule,
    AccessRequestsModule,
    MqttModule,
  ],
  controllers: [],
  providers: [
    // 🛡️ Rate Limit Guard tạm thời tắt để debug - đang có lỗi HR bị đẩy ra
    /*
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    */
  ],
})
export class AppModule {}
