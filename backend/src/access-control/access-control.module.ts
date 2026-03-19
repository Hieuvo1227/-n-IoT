// Module AccessControl điều phối luồng verifyAccess và tích hợp RiskEngine + AccessLog (MongoDB).

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { AccessControlService } from './access-control.service';
import { AccessControlController } from './access-control.controller';
import { RiskEngineService } from './risk-engine.service';
import { Device } from '../domain/entities/device.entity';
import { Credential } from '../domain/entities/credential.entity';
import { User } from '../domain/entities/user.entity';
import { Zone } from '../domain/entities/zone.entity';
import { AccessLog, AccessLogSchema } from '../domain/schemas/access-log.schema';
import { LiveModule } from '../live/live.module';
import { WebsocketModule } from '../websocket/websocket.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MqttController } from './mqtt.controller';
import { AuthModule } from '../auth/auth.module';
import { DevicesModule } from '../devices/devices.module';
import { AccessLogsController } from './access-logs.controller';
import { SettingsModule } from '../settings/settings.module';
import { AlertsModule } from '../alerts/alerts.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Device, Credential, User, Zone]),
    MongooseModule.forFeature([
      { name: AccessLog.name, schema: AccessLogSchema },
    ]),
    ClientsModule.registerAsync([
      {
        name: 'MQTT_CLIENT',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.MQTT,
          options: {
            url: config.get<string>('MQTT_BROKER_URL'),
          },
        }),
      },
    ]),
    LiveModule,
    WebsocketModule,
    AuthModule,
    DevicesModule,
    SettingsModule,
    AlertsModule,
  ],
  providers: [AccessControlService, RiskEngineService],
  controllers: [AccessControlController, MqttController, AccessLogsController],
})
export class AccessControlModule {}
