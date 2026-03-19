import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlertsService } from './alerts.service';
import { AlertsController } from './alerts.controller';
import { SecurityAlert, SecurityAlertSchema } from '../domain/schemas/security-alert.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SecurityAlert.name, schema: SecurityAlertSchema },
    ]),
  ],
  providers: [AlertsService],
  controllers: [AlertsController],
  exports: [AlertsService],
})
export class AlertsModule {}
