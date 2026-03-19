import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification, NotificationDocument } from '../domain/schemas/notification.schema';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    private readonly wsGateway: AlertWebsocketGateway,
  ) {}

  async createForUser(userId: string, data: { title: string; message: string; level?: 'INFO' | 'WARNING' | 'CRITICAL'; metadata?: any }) {
    const notification = new this.notificationModel({
      user_id: userId,
      ...data,
    });
    const saved = await notification.save();
    
    // Emit to socket room for this user
    this.wsGateway.server.to(`user_${userId}`).emit('new-notification', saved);
    
    return saved;
  }

  async findByUser(userId: string, limit: number = 20) {
    return this.notificationModel
      .find({ user_id: userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  async markAsRead(id: string) {
    return this.notificationModel.findByIdAndUpdate(id, { read: true }, { new: true }).exec();
  }

  async markAllRead(userId: string) {
    return this.notificationModel.updateMany({ user_id: userId, read: false }, { read: true }).exec();
  }
}
