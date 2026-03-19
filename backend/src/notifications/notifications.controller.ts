import { Controller, Get, Patch, Param, UseGuards, Request } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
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
}
