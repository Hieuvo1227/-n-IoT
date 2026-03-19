import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SystemAuditLog, SystemAuditLogDocument } from '../domain/schemas/system-audit-log.schema';

@Injectable()
export class AuditService {
  constructor(
    @InjectModel(SystemAuditLog.name)
    private auditLogModel: Model<SystemAuditLogDocument>,
  ) {}

  async createAuditLog(data: any): Promise<SystemAuditLog> {
    const newLog = new this.auditLogModel(data);
    return newLog.save();
  }

  async findAllLogs(filters: any = {}): Promise<SystemAuditLog[]> {
    const query: any = {};
    
    if (filters.actor_role) query.actor_role = filters.actor_role;
    if (filters.actor_name) query.actor_name = { $regex: filters.actor_name, $options: 'i' };
    if (filters.method) query.method = filters.method;
    if (filters.status_code) {
      if (filters.status_code === 'SUCCESS') query.status_code = { $lt: 400 };
      else if (filters.status_code === 'ERROR') query.status_code = { $gte: 400 };
      else query.status_code = Number(filters.status_code);
    }
    
    if (filters.startDate || filters.endDate) {
      query.timestamp = {};
      if (filters.startDate) query.timestamp.$gte = new Date(filters.startDate);
      if (filters.endDate) query.timestamp.$lte = new Date(filters.endDate);
    }

    return this.auditLogModel.find(query).sort({ timestamp: -1 }).limit(500).exec();
  }
}
