import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ZonesService } from './zones.service';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Zones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('zones')
export class ZonesController {
  constructor(private readonly zonesService: ZonesService) {}

  @Post()
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Tạo vùng không gian mới' })
  @ApiResponse({ status: 201, description: 'Vùng mới đã được khởi tạo.' })
  create(@Body() createZoneDto: CreateZoneDto) {
    return this.zonesService.create(createZoneDto);
  }

  @Get()
  @UseInterceptors(CacheInterceptor)
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Danh sách tất cả các vùng' })
  findAll() {
    return this.zonesService.findAll();
  }

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một vùng' })
  findOne(@Param('id') id: string) {
    return this.zonesService.findOne(+id);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Cập nhật thông tin vùng' })
  update(@Param('id') id: string, @Body() updateZoneDto: UpdateZoneDto) {
    return this.zonesService.update(+id, updateZoneDto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Xóa vùng khỏi hệ thống' })
  remove(@Param('id') id: string) {
    return this.zonesService.remove(+id);
  }
}
