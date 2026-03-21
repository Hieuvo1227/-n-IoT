import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { AccessProfilesService } from './profiles.service';
import { CreateAccessProfileDto, UpdateAccessProfileDto } from './dto/access-profile.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Access Profiles')
@ApiBearerAuth()
@Controller('access-profiles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AccessProfilesController {
  constructor(private readonly profilesService: AccessProfilesService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Tạo bản mẫu quyền truy cập mới (Access Profile)' })
  create(@Body() createDto: CreateAccessProfileDto) {
    return this.profilesService.create(createDto);
  }

  @Get()
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Danh sách tất cả các bản mẫu quyền' })
  findAll() {
    return this.profilesService.findAll();
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Chi tiết một bản mẫu quyền' })
  findOne(@Param('id') id: string) {
    return this.profilesService.findOne(id);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Cập nhật bản mẫu quyền' })
  update(@Param('id') id: string, @Body() updateDto: UpdateAccessProfileDto) {
    return this.profilesService.update(id, updateDto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Xóa bản mẫu quyền' })
  remove(@Param('id') id: string) {
    return this.profilesService.remove(id);
  }
}
