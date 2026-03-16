// Module gốc của SAMS backend, dùng để gom và cấu hình các module con
// và thiết lập kết nối tới PostgreSQL (TypeORM) và MongoDB (Mongoose) bằng biến môi trường.

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from './users/users.module';
import { DevicesModule } from './devices/devices.module';
import { RolesModule } from './roles/roles.module';
import { ZonesModule } from './zones/zones.module';
import { AccessControlModule } from './access-control/access-control.module';
import { LiveModule } from './live/live.module';
import { WebsocketModule } from './websocket/websocket.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // Nạp biến môi trường từ file .env ở thư mục backend
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Kết nối PostgreSQL qua TypeORM, sử dụng DATABASE_URL trong .env
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        autoLoadEntities: true,
        synchronize: false,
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
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
