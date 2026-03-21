import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/entities/user.entity';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification, NotificationDocument } from '../domain/schemas/notification.schema';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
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

  async broadcast(data: { title: string; message: string; level?: 'INFO' | 'WARNING' | 'CRITICAL'; metadata?: any }) {
    const users = await this.userRepo.find({
      where: { status: 'ACTIVE' },
      select: ['id']
    });

    if (users.length === 0) return { success: true, targets: 0 };

    const userIds = users.map(u => u.id);
    
    // Persistent storage for each user - this also emits 'new-notification' to each user via socket
    return this.createForMultipleUsers(userIds, data);
  }

  async createForMultipleUsers(userIds: string[], data: { title: string; message: string; level?: 'INFO' | 'WARNING' | 'CRITICAL'; metadata?: any }) {
    const notifications = userIds.map(userId => ({
      user_id: userId,
      ...data,
    }));
    
    const saved = await this.notificationModel.insertMany(notifications);
    
    // Notify each user via socket - ensure we use the saved object which has the _id
    saved.forEach(notif => {
      this.wsGateway.server.to(`user_${notif.user_id}`).emit('new-notification', notif);
    });
    
    return saved;
  }

  async sendToDepartment(department: string, data: { title: string; message: string; level?: 'INFO' | 'WARNING' | 'CRITICAL'; metadata?: any }) {
    const users = await this.userRepo.find({
      where: { department, status: 'ACTIVE' },
      select: ['id']
    });

    if (users.length === 0) return { success: true, count: 0 };

    const userIds = users.map(u => u.id);
    return this.createForMultipleUsers(userIds, data);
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
