import { Controller, Post, UseGuards, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('security')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SecurityController {
  constructor(
    @Inject('MQTT_CLIENT') private readonly mqttClient: ClientProxy,
  ) {}

  @Post('lockdown')
  @Roles('SECURITY', 'SUPER_ADMIN')
  async enableLockdown() {
    const payload = { command: 'LOCKDOWN_ENABLE', timestamp: new Date().toISOString() };
    this.mqttClient.emit('sams/system/broadcast', payload);
    return { message: 'GLOBAL LOCKDOWN INITIATED', status: 'LOCKED' };
  }

  @Post('lockdown/lift')
  @Roles('SECURITY', 'ADMIN')
  async liftLockdown() {
    const payload = { command: 'LOCKDOWN_DISABLE', timestamp: new Date().toISOString() };
    this.mqttClient.emit('sams/system/broadcast', payload);
    return { message: 'GLOBAL LOCKDOWN LIFTED', status: 'NORMAL' };
  }
}
