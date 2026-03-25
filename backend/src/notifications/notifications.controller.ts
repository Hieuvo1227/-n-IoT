import { Controller, Get, Post, Patch, Param, UseGuards, Request, Body } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Request as ExpressRequest } from 'express';
import { Role } from '../common/enums/role.enum';

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async getMyNotifications(@Request() req: any) {
    const userId = req.user.userId;
    return this.notificationsService.findByUser(userId);
  }

  @Patch(':id/read')
  async readNotification(@Param('id') id: string) {
    return this.notificationsService.markAsRead(id);
  }

  @Patch('read-all')
  async readAll(@Request() req: any) {
    const userId = req.user.userId;
    return this.notificationsService.markAllRead(userId);
  }

  @Post('send')
  @Roles(Role.SYSADMIN, Role.HR, Role.SECURITY)
  async sendNotification(
    @Body() body: { 
      targetType: 'ALL' | 'SPECIFIC' | 'DEPARTMENT', 
      userIds?: string[], 
      department?: string,
      title: string, 
      message: string, 
      level?: 'INFO' | 'WARNING' | 'CRITICAL' 
    }
  ) {
    const data = {
      title: body.title,
      message: body.message,
      level: body.level || 'INFO'
    };

    if (body.targetType === 'ALL') {
      return this.notificationsService.broadcast(data);
    } else if (body.targetType === 'DEPARTMENT') {
      return this.notificationsService.sendToDepartment(body.department || '', data);
    } else {
      return this.notificationsService.createForMultipleUsers(body.userIds || [], data);
    }
  }
}
