// Module gốc của SAMS backend, dùng để gom và cấu hình các module con
// và thiết lập kết nối tới PostgreSQL (TypeORM) và MongoDB (Mongoose) bằng biến môi trường.

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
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
import { EmailModule } from './common/email.module';

@Module({
  imports: [
    // Nạp biến môi trường từ file .env ở thư mục backend
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    EventEmitterModule.forRoot(),

    // Kết nối PostgreSQL qua TypeORM, sử dụng DATABASE_URL trong .env
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),

    // Kết nối MongoDB qua Mongoose, sử dụng MONGODB_URI trong .env
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI,
      }),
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
    EmailModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
