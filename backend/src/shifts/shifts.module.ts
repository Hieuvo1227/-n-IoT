import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ShiftsService } from './shifts.service';
import { ShiftsController } from './shifts.controller';
import { ShiftLog, ShiftLogSchema } from '../domain/schemas/shift-log.schema';
import { SecurityAlert, SecurityAlertSchema } from '../domain/schemas/security-alert.schema';
import { AccessLog, AccessLogSchema } from '../domain/schemas/access-log.schema';
import { UsersModule } from '../users/users.module'; // To resolve user details if needed

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ShiftLog.name, schema: ShiftLogSchema },
      { name: SecurityAlert.name, schema: SecurityAlertSchema },
      { name: AccessLog.name, schema: AccessLogSchema },
    ]),
    UsersModule,
  ],
  controllers: [ShiftsController],
  providers: [ShiftsService],
})
export class ShiftsModule {}
