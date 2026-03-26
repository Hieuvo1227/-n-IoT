import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { GuestsService } from './guests.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { InviteGuestDto } from './dto/invite-guest.dto';

@ApiTags('Guests')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('guests')
export class GuestsController {
  constructor(private readonly guestsService: GuestsService) {}

  @Post('invite')
  @ApiOperation({ summary: 'Tạo lời mời khách truy cập mới' })
  invite(@Body() dto: InviteGuestDto, @Req() req: any) {
    return this.guestsService.invite(dto, req.user.userId);
  }

  @Get('my-invites')
  @ApiOperation({ summary: 'Lấy danh sách khách đã bảo lãnh của tôi' })
  getMyInvites(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.guestsService.findAllBySponsor(req.user.userId, { page, limit });
  }

  @Patch(':id/revoke')
  @ApiOperation({ summary: 'Thu hồi quyền truy cập của khách' })
  revoke(@Param('id') id: string, @Req() req: any) {
    return this.guestsService.revoke(id, req.user.userId);
  }
}
