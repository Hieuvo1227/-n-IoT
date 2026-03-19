// Controller AccessControl cung cấp API mock POST /api/test-swipe để test verifyAccess(mac_address, rfid_uid).

import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AccessControlService } from './access-control.service';
import { SettingsService } from '../settings/settings.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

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
  ) {}

  @Post('test-swipe')
  testSwipe(@Body() body: TestSwipeDto) {
    return this.accessControlService.verifyAccess({
      mac_address: body.mac_address,
      rfid_uid: body.rfid_uid,
    });
  }

  /**
   * Kích hoạt Emergency Lockdown toàn bộ hệ thống.
   * - Lưu is_system_locked = true vào DB (ESP32 mới restart sẽ biết trạng thái).
   * - Broadcast DENY_ALL qua WebSocket đến Live Monitor.
   */
  @Post('lockdown')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SECURITY')
  @ApiOperation({ summary: 'Kích hoạt khóa khẩn cấp toàn hệ thống' })
  async lockdown() {
    const result = await this.settingsService.setLockdown(true);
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
  @Roles('ADMIN', 'SECURITY')
  @ApiOperation({ summary: 'Hủy khóa khẩn cấp — khôi phục hoạt động bình thường' })
  async unlock() {
    const result = await this.settingsService.setLockdown(false);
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
