import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CleanupService } from './cleanup.service';
import { WebsocketModule } from '../websocket/websocket.module';
import { AccessLog, AccessLogSchema } from '../domain/schemas/access-log.schema';
import { Guest, GuestSchema } from '../domain/schemas/guest.schema';
import { SystemAuditLog, SystemAuditLogSchema } from '../domain/schemas/system-audit-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AccessLog.name, schema: AccessLogSchema },
      { name: Guest.name, schema: GuestSchema },
      { name: SystemAuditLog.name, schema: SystemAuditLogSchema },
    ]),
    WebsocketModule, // Provide AlertWebsocketGateway
  ],
  providers: [CleanupService],
})
export class CleanupModule {}
