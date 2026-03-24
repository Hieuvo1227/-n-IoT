import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MqttService } from './mqtt.service';
import { Device } from '../domain/entities/device.entity';
import { Credential } from '../domain/entities/credential.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { AuditModule } from '../audit/audit.module';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Device, Credential, AccessRule]),
    AuditModule,
    WebsocketModule,
  ],
  providers: [MqttService],
  exports: [MqttService],
})
export class MqttModule {}
