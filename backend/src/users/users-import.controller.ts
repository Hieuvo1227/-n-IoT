import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { 
  ApiTags, 
  ApiOperation, 
  ApiConsumes, 
  ApiBearerAuth,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsersImportService } from './users-import.service';

@ApiTags('Users Import')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersImportController {
  constructor(private readonly importService: UsersImportService) {}

  @Post('import')
  @Roles('ADMIN', 'HR')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ 
    summary: 'Import danh sách người dùng từ file CSV',
    description: 'Chấp nhận file .csv chứa thông tin nhân sự. Tự động bỏ qua dòng lỗi và trả về báo cáo chi tiết.' 
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Import hoàn tất, trả về thống kê success/failed.' })
  @ApiResponse({ status: 400, description: 'File không hợp lệ hoặc thiếu file.' })
  async importUsers(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Vui lòng cung cấp file CSV để import.');
    }

    if (!file.originalname.endsWith('.csv')) {
       throw new BadRequestException('Hệ thống chỉ chấp nhận định dạng file .csv');
    }

    return this.importService.importUsers(file.buffer);
  }
}
