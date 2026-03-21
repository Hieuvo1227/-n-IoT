import { Controller, Get, Patch, Body, UseGuards, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Lấy cấu hình hệ thống toàn cục' })
  getSettings() {
    return this.settingsService.getSettings();
  }

  @Patch()
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Cập nhật cấu hình hệ thống' })
  updateSettings(@Body() dto: UpdateSettingDto) {
    return this.settingsService.updateSettings(dto);
  }

  @Get('health')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Kiểm tra trạng thái kết nối Database' })
  checkHealth() {
    return this.settingsService.checkDatabaseHealth();
  }

  @Post('purge-logs')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Xóa nhật ký cũ (mặc định > 30 ngày)' })
  purgeLogs() {
    return this.settingsService.purgeOldLogs(30);
  }
}
