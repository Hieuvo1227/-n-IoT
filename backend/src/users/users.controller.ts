import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  findMe(@Req() req: any) {
    return this.usersService.findOne(req.user.sub);
  }

  @Patch('me')
  updateMe(@Req() req: any, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(req.user.sub, updateUserDto);
  }

  /**
   * Vô hiệu hóa thẻ RFID bị mất của người dùng hiện tại.
   */
  @Post('me/report-lost-card')
  @ApiOperation({ summary: 'Báo mất thẻ RFID — vô hiệu hóa ngay lập tức' })
  reportLostCard(@Req() req: any) {
    return this.usersService.reportLostCard(req.user.sub);
  }

  @Get('admins')
  @Roles('SUPER_ADMIN')
  findAdmins() {
    return this.usersService.findAdminLevelUsers();
  }

  @Post('admins')
  @Roles('SUPER_ADMIN')
  createAdmin(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  @Patch(':id/revoke')
  @Roles('HR', 'ADMIN')
  revoke(@Param('id') id: string) {
    return this.usersService.revoke(id);
  }

  // ─────────────── RFID MANAGEMENT ───────────────
  @Get(':id/credentials')
  @Roles('HR', 'ADMIN')
  @ApiOperation({ summary: 'Xem danh sách thẻ RFID / credential của user' })
  listCredentials(@Param('id') id: string) {
    return this.usersService.listCredentials(id);
  }

  @Post(':id/assign-rfid')
  @Roles('HR', 'ADMIN')
  @ApiOperation({ summary: 'Gán thẻ RFID mới cho user (thẻ cũ bị vô hiệu hóa tự động)' })
  assignRfid(@Param('id') id: string, @Body('rfid_uid') rfidUid: string) {
    return this.usersService.assignRfid(id, rfidUid);
  }

  @Delete('credentials/:credId')
  @Roles('HR', 'ADMIN')
  @ApiOperation({ summary: 'Thu hồi credential theo ID' })
  revokeCredential(@Param('credId') credId: string) {
    return this.usersService.revokeCredential(credId);
  }
}
