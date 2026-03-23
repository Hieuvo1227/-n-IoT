import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseIntPipe,
  Req,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AccessRulesService } from './access-rules.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateAccessRuleDto } from './dto/create-access-rule.dto';
import { UpdateAccessRuleDto } from './dto/update-access-rule.dto';

@ApiTags('Access Rules')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('access-rules')
export class AccessRulesController {
  constructor(private readonly rulesService: AccessRulesService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Lấy danh sách tất cả các quy tắc truy cập' })
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('roleId') roleId?: number,
    @Query('zoneId') zoneId?: number,
  ) {
    return this.rulesService.findAll({ page, limit, search, roleId, zoneId }, req.user);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Lấy chi tiết một quy tắc truy cập' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.rulesService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Tạo quy tắc truy cập mới' })
  create(@Body() data: CreateAccessRuleDto, @Req() req: any) {
    return this.rulesService.create(data, req.user);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Cập nhật quy tắc truy cập' })
  update(@Param('id', ParseIntPipe) id: number, @Body() data: UpdateAccessRuleDto, @Req() req: any) {
    return this.rulesService.update(id, data, req.user);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Xóa quy tắc truy cập' })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.rulesService.remove(id, req.user);
  }
}
