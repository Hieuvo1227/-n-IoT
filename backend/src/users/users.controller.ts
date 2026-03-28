import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Put, Query, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/rbac';
import { Role } from '../common/rbac';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Lấy thông tin profile của chính mình' })
  async findMe(@Req() req: any) {
    const user = await this.usersService.findOne(req.user.userId);
    if (!user) {
      throw new NotFoundException('User profile not found. Please log in again.');
    }
    return user;
  }

  @Get('me/credentials')
  @ApiOperation({ summary: 'Xem danh sách thẻ RFID của chính mình' })
  findMyCredentials(@Req() req: any) {
    return this.usersService.listCredentials(req.user.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Cập nhật profile cá nhân' })
  @ApiBody({ type: UpdateUserDto })
  updateMe(@Req() req: any, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(req.user.userId, updateUserDto);
  }

  /**
   * Vô hiệu hóa thẻ RFID bị mất của người dùng hiện tại.
   */
  @Post('me/report-lost-card')
  @ApiOperation({ summary: 'Báo mất thẻ RFID — vô hiệu hóa ngay lập tức' })
  reportLostCard(@Req() req: any) {
    return this.usersService.reportLostCard(req.user.userId);
  }

  @Get('admins')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Danh sách nhân sự cấp cao (Admins)' })
  findAdmins(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('status') status?: string
  ) {
    return this.usersService.findAdminLevelUsers({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
      role,
      status
    });
  }

  @Post('admins')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Tạo tài khoản Admin mới' })
  @ApiBody({ type: CreateUserDto })
  createAdmin(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Tạo nhân viên mới' })
  @ApiBody({ type: CreateUserDto })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.HR, Role.SECURITY)
  @ApiOperation({ summary: 'Danh sách tất cả nhân sự (hỗ trợ phân trang và tìm kiếm)' })
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string
  ) {
    return this.usersService.findAll(req.user.roles, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
    });
  }

  @Get('departments')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Lấy danh sách các phòng ban duy nhất' })
  async getDepartments() {
    return this.usersService.getDepartments();
  }
  
  @Get('roles')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Lấy danh sách các vai trò hệ thống' })
  async getRoles() {
    return this.usersService.getRoles();
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.HR, Role.SECURITY)
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một nhân viên' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Cập nhật thông tin nhân viên theo ID' })
  @ApiBody({ type: UpdateUserDto })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @Req() req: any) {
    return this.usersService.update(id, updateUserDto, req.user.roles);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Xóa nhân viên khỏi hệ thống' })
  remove(@Param('id') id: string, @Req() req: any) {
    return this.usersService.remove(id, req.user.roles);
  }

  @Patch(':id/offboard')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Chấm dứt hợp đồng 1 chạm (1-Click Offboarding)' })
  offboard(@Param('id') id: string, @Req() req: any) {
    return this.usersService.offboard(id, req.user.roles);
  }

  @Patch(':id/revoke')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Thu hồi toàn bộ quyền truy cập của nhân viên' })
  revoke(@Param('id') id: string, @Req() req: any) {
    return this.usersService.revoke(id, req.user.roles);
  }

  // ─────────────── RFID MANAGEMENT ───────────────
  @Get(':id/credentials')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Xem danh sách thẻ RFID / credential của user' })
  listCredentials(@Param('id') id: string, @Req() req: any) {
    return this.usersService.listCredentials(id, req.user.roles);
  }

  @Put(':id/rfid')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Gán/Cập nhật thẻ RFID cho user (thẻ cũ bị vô hiệu hóa)' })
  assignRfid(@Param('id') id: string, @Body('rfid_uid') rfidUid: string, @Req() req: any) {
    return this.usersService.assignRfid(id, rfidUid, req.user.roles);
  }

  @Delete('credentials/:credId')
  @Roles(Role.SUPER_ADMIN, Role.HR)
  @ApiOperation({ summary: 'Thu hồi credential theo ID' })
  revokeCredential(@Param('credId') credId: string, @Req() req: any) {
    return this.usersService.revokeCredential(credId, req.user.roles);
  }
}
