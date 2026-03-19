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
  findAll() {
    return this.rulesService.findAll();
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
  create(@Body() data: CreateAccessRuleDto) {
    return this.rulesService.create(data);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Cập nhật quy tắc truy cập' })
  update(@Param('id', ParseIntPipe) id: number, @Body() data: UpdateAccessRuleDto) {
    return this.rulesService.update(id, data);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Xóa quy tắc truy cập' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.rulesService.remove(id);
  }
}
