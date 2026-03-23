import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessRequest, AccessRequestStatus } from '../domain/entities/access-request.entity';
import { CreateAccessRequestDto, UpdateAccessRequestDto } from './dto/access-request.dto';
import { User } from '../domain/entities/user.entity';
import { Zone } from '../domain/entities/zone.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { AccessProfile } from '../domain/entities/access-profile.entity';
import { GuestsService } from '../guests/guests.service';


@Injectable()
export class AccessRequestsService {
  constructor(
    @InjectRepository(AccessRequest)
    private readonly requestRepo: Repository<AccessRequest>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
    @InjectRepository(AccessRule)
    private readonly ruleRepo: Repository<AccessRule>,
    @InjectRepository(AccessProfile)
    private readonly profileRepo: Repository<AccessProfile>,
    private readonly guestsService: GuestsService,
  ) {}


  async create(userId: string | null, dto: CreateAccessRequestDto): Promise<AccessRequest> {
    const zone = await this.zoneRepo.findOneBy({ id: dto.zone_id });
    if (!zone) throw new NotFoundException(`Zone #${dto.zone_id} not found`);

    // Check if a pending request already exists for this user/guest and zone
    const whereClause: any = {
      zone_id: dto.zone_id,
      status: AccessRequestStatus.PENDING,
    };

    if (userId) {
      whereClause.user_id = userId;
    } else if (dto.guest_email) {
      whereClause.guest_email = dto.guest_email;
    }

    const existing = await this.requestRepo.findOne({ where: whereClause });

    if (existing) {
      throw new BadRequestException('Bạn đã gửi một yêu cầu đang chờ xử lý cho khu vực này.');
    }

    const request = this.requestRepo.create({
      user_id: userId,
      guest_name: dto.guest_name,
      guest_email: dto.guest_email,
      guest_phone: dto.guest_phone,
      zone_id: dto.zone_id,
      reason: dto.reason,
    });

    return this.requestRepo.save(request);
  }

  async findMyRequests(userId: string): Promise<AccessRequest[]> {
    return this.requestRepo.find({
      where: { user_id: userId },
      relations: ['zone'],
      order: { created_at: 'DESC' },
    });
  }

  async findAll(): Promise<AccessRequest[]> {
    return this.requestRepo.find({
      relations: ['user', 'zone', 'processed_by'],
      order: { created_at: 'DESC' },
    });
  }

  async updateStatus(id: string, adminId: string, dto: UpdateAccessRequestDto): Promise<AccessRequest> {
    const request = await this.requestRepo.findOne({
      where: { id },
      relations: ['user', 'zone'],
    });

    if (!request) throw new NotFoundException(`Request #${id} not found`);
    if (request.status !== AccessRequestStatus.PENDING) {
      throw new BadRequestException('Yêu cầu này đã được xử lý trước đó.');
    }

    request.status = dto.status as AccessRequestStatus;
    request.admin_comment = dto.admin_comment || '';
    request.processed_by_id = adminId;
    request.processed_at = new Date();

    if (dto.status === 'APPROVED') {
      if (request.user) {
        await this.provisionAccess(request.user, request.zone);
      } else if (request.guest_email) {
        // Automatically create a Guest Invitation/QR for the guest
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        try {
          await this.guestsService.invite({
            guest_name: request.guest_name || 'Guest',
            guest_email: request.guest_email,
            valid_from: now.toISOString(),
            valid_to: tomorrow.toISOString(),
            zone_ids: [request.zone_id.toString()],
          }, adminId);
          console.log(`Automated guest invitation created for request #${id}`);
        } catch (error) {
          console.error(`Failed to create automated guest invitation for request #${id}:`, error);
        }
      }
    }

    return this.requestRepo.save(request);
  }

  private async provisionAccess(user: User, zone: Zone) {
    // 1. Ensure user has a private Access Profile
    let profile = user.access_profile;
    
    if (!profile) {
      const profileName = `Individual Profile: ${user.full_name} (${user.id.slice(0, 8)})`;
      profile = this.profileRepo.create({
        name: profileName,
        description: `Quyền truy cập cá nhân được phê duyệt qua yêu cầu hệ thống.`,
      });
      profile = await this.profileRepo.save(profile);

      // Link user to this profile
      user.access_profile = profile;
      await this.userRepo.save(user);
    }

    // 2. Check if rule already exists for this profile and zone
    const existingRule = await this.ruleRepo.findOne({
      where: {
        profile: { id: profile.id },
        zone: { id: zone.id },
      },
    });

    if (!existingRule) {
      // 3. Create Access Rule (Default to all days, full time)
      const rule = this.ruleRepo.create({
        profile,
        zone,
        allowed_days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
        start_time: '00:00:00',
        end_time: '23:59:59',
      });
      await this.ruleRepo.save(rule);
    }
  }
}
