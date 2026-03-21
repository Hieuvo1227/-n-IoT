import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DepartmentsService } from './departments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Departments')
@Controller('departments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  @UseInterceptors(CacheInterceptor)
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Lấy danh sách tất cả phòng ban' })
  findAll() {
    return this.departmentsService.findAll();
  }

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @Roles('SUPER_ADMIN', 'HR')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một phòng ban' })
  findOne(@Param('id') id: string) {
    return this.departmentsService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Tạo phòng ban mới' })
  create(@Body() data: { name: string; description?: string }) {
    return this.departmentsService.create(data);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Cập nhật thông tin phòng ban' })
  update(@Param('id') id: string, @Body() data: { name?: string; description?: string }) {
    return this.departmentsService.update(id, data);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Xóa phòng ban' })
  remove(@Param('id') id: string) {
    return this.departmentsService.remove(id);
  }
}
