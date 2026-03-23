import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { Guest, GuestDocument } from '../domain/schemas/guest.schema';
import { InviteGuestDto } from './dto/invite-guest.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UsersService } from '../users/users.service';

@Injectable()
export class GuestsService {
  private readonly logger = new Logger(GuestsService.name);

  constructor(
    @InjectModel(Guest.name)
    private readonly guestModel: Model<GuestDocument>,
    private readonly jwtService: JwtService,
    private readonly eventEmitter: EventEmitter2,
    private readonly usersService: UsersService,
  ) {}

  async invite(dto: InviteGuestDto, sponsorId: string) {
    const { guest_name, guest_email, valid_from, valid_to, zone_ids } = dto;

    const fromDate = new Date(valid_from);
    const toDate = new Date(valid_to);

    // 1. Create the guest record
    const guest = new this.guestModel({
      guest_name,
      guest_email,
      sponsor_id: sponsorId,
      valid_from: fromDate,
      valid_to: toDate,
      zone_ids,
      status: 'ACTIVE',
    });

    const savedGuest = await guest.save();

    // 2. Generate specialized JWT token
    const payload = {
      sub: savedGuest._id.toString(), // The ID of the guest record
      name: guest_name,
      sponsor_id: sponsorId,
      purpose: 'guest_access',
      zone_ids: zone_ids,
      valid_to: toDate.getTime(),
    };

    // Calculate expiration in seconds for JWT
    const expiresIn = Math.floor((toDate.getTime() - Date.now()) / 1000);
    const token = this.jwtService.sign(payload, { expiresIn: Math.max(expiresIn, 0) });

    // 3. Update guest with token (for reference/revocation logic)
    savedGuest.token = token;
    await savedGuest.save();

    // 4. Emit event for Email sending
    const sponsor = await this.usersService.findOne(sponsorId);
    this.eventEmitter.emit('guest.invited', {
      guestName: guest_name,
      guestEmail: guest_email,
      sponsorName: sponsor?.full_name || 'Administrator',
      validTo: toDate.toLocaleString('vi-VN'),
      token: token
    });

    return savedGuest;
  }

  async findAllBySponsor(sponsorId: string, query: { page?: number; limit?: number }) {
    const { page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.guestModel.find({ sponsor_id: sponsorId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.guestModel.countDocuments({ sponsor_id: sponsorId }).exec()
    ]);

    return {
      data,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async revoke(id: string, sponsorId: string) {
    const guest = await this.guestModel.findById(id);
    if (!guest) {
      throw new NotFoundException(`Guest invite ${id} not found`);
    }

    if (guest.sponsor_id !== sponsorId) {
      throw new ForbiddenException('You are not authorized to revoke this invite');
    }

    guest.status = 'REVOKED';
    return guest.save();
  }

  async findById(id: string): Promise<GuestDocument | null> {
    return this.guestModel.findById(id).exec();
  }
}
