import { Controller, Get, Post, Body, Patch, Param, UseGuards, Req } from '@nestjs/common';
import { AccessRequestsService } from './access-requests.service';
import { CreateAccessRequestDto, UpdateAccessRequestDto } from './dto/access-request.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Access Requests')
@ApiBearerAuth()
@Controller('access-requests')
export class AccessRequestsController {
  constructor(private readonly accessRequestsService: AccessRequestsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Gửi yêu cầu quyền truy cập cơ sở mới (Nội bộ)' })
  create(@Req() req: any, @Body() createAccessRequestDto: CreateAccessRequestDto) {
    return this.accessRequestsService.create(req.user.userId, createAccessRequestDto);
  }

  @Post('public')
  @ApiOperation({ summary: 'Gửi yêu cầu quyền truy cập cơ sở mới (Công cộng)' })
  createPublic(@Body() createAccessRequestDto: CreateAccessRequestDto) {
    return this.accessRequestsService.create(null, createAccessRequestDto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Xem danh sách yêu cầu của chính mình' })
  findMyRequests(@Req() req: any) {
    return this.accessRequestsService.findMyRequests(req.user.userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN', 'HR')
  @ApiOperation({ summary: 'Danh sách tất cả yêu cầu (Admin/HR)' })
  findAll() {
    return this.accessRequestsService.findAll();
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Phê duyệt hoặc từ chối yêu cầu' })
  updateStatus(
    @Param('id') id: string,
    @Req() req: any,
    @Body() updateAccessRequestDto: UpdateAccessRequestDto,
  ) {
    return this.accessRequestsService.updateStatus(id, req.user.userId, updateAccessRequestDto);
  }
}
