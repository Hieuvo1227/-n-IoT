// Controller AccessControl cung cấp API mock POST /api/test-swipe để test verifyAccess(mac_address, rfid_uid).

import { Body, Controller, Get, Post, UseGuards, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { ClientProxy } from '@nestjs/microservices';
import { AccessControlService } from './access-control.service';
import { SettingsService } from '../settings/settings.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';
import { Role } from '../common/enums/role.enum';

class TestSwipeDto {
  mac_address: string;
  rfid_uid: string;
}

@ApiTags('Access Control')
@ApiBearerAuth()
@Controller('access-control')
export class AccessControlController {
  constructor(
    private readonly accessControlService: AccessControlService,
    private readonly settingsService: SettingsService,
    private readonly alertGateway: AlertWebsocketGateway,
    @Inject('MQTT_CLIENT') private readonly mqttClient: ClientProxy,
  ) {}

  @Post('test-swipe')
  @ApiOperation({ 
    summary: 'Mock quẹt thẻ RFID (Test Only)', 
    description: 'Giả lập một tín hiệu quẹt thẻ từ thiết bị IoT để kiểm tra logic verifyAccess.' 
  })
  @ApiResponse({ status: 201, description: 'Kết quả verify (GRANTED/DENY/LOCKDOWN).' })
  testSwipe(@Body() body: TestSwipeDto) {
    return this.accessControlService.verifyAccess({
      mac_address: body.mac_address,
      rfid_uid: body.rfid_uid,
    });
  }

  /**
   * Kích hoạt Emergency Lockdown toàn bộ hệ thống.
   */
  @Post('lockdown')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SYSADMIN)
  @ApiOperation({ 
    summary: 'Kích hoạt khóa khẩn cấp toàn hệ thống',
    description: 'Chỉ SYSADMIN mới có quyền. Gửi lệnh LOCKDOWN tới toàn bộ thiết bị qua MQTT và thông báo qua WS.'
  })
  @ApiResponse({ status: 201, description: 'Hệ thống đã chuyển sang trạng thái LOCKDOWN.' })
  async lockdown() {
    const result = await this.settingsService.setLockdown(true);
    
    this.mqttClient.emit('sams/door/command/all', {
      command: 'LOCKDOWN',
      active: true,
    });

    this.alertGateway.broadcastLockdown(true);

    return {
      message: 'EMERGENCY LOCKDOWN ACTIVATED. All access requests will be denied.',
      ...result,
    };
  }

  /**
   * Gỡ bỏ Emergency Lockdown — khôi phục hoạt động bình thường.
   */
  @Post('unlock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SYSADMIN)
  @ApiOperation({ 
    summary: 'Hủy khóa khẩn cấp',
    description: 'Khôi phục hệ thống về trạng thái hoạt động bình thường.'
  })
  @ApiResponse({ status: 201, description: 'Hệ thống đã được mở khóa.' })
  async unlock() {
    const result = await this.settingsService.setLockdown(false);

    // Broadcast MQTT to all devices
    this.mqttClient.emit('sams/door/command/all', {
      command: 'LOCKDOWN',
      active: false,
    });

    // Notify WebSockets
    this.alertGateway.broadcastLockdown(false);

    return {
      message: 'Lockdown lifted. System is now operational.',
      ...result,
    };
  }

  /**
   * ESP32 có thể poll endpoint này sau khi khởi động lại để biết trạng thái hiện tại.
   */
  @Get('lockdown-status')
  @ApiOperation({ summary: 'Trạng thái khóa hiện tại (ESP32 poll sau reboot)' })
  getLockdownStatus() {
    return this.settingsService.getLockdownStatus();
  }
}
