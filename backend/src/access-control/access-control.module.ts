// Module AccessControl điều phối luồng verifyAccess và tích hợp RiskEngine + AccessLog (MongoDB).

import { Module } from '@nestjs/common';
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

@Module({
  imports: [
    TypeOrmModule.forFeature([Device, Credential, User, Zone]),
    MongooseModule.forFeature([
      { name: AccessLog.name, schema: AccessLogSchema },
    ]),
    ClientsModule.register([
      {
        name: 'MQTT_CLIENT',
        transport: Transport.MQTT,
        options: {
          url: 'mqtt://broker.emqx.io', // Public broker cho test nội bộ
        },
      },
    ]),
    LiveModule,
    WebsocketModule,
  ],
  providers: [AccessControlService, RiskEngineService],
  controllers: [AccessControlController, MqttController],
})
export class AccessControlModule {}
