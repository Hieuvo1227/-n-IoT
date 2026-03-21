import { Controller, Patch, Post, Body, UseGuards, Request, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AccountService } from './account.service';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Patch('profile')
  @ApiOperation({ summary: 'Cập nhật hồ sơ cá nhân' })
  async updateProfile(@Request() req: any, @Body() body: { name?: string; phone?: string; avatar_url?: string }) {
    return this.accountService.updateProfile(req.user.userId, body);
  }

  @Post('avatar')
  @ApiOperation({ summary: 'Tải lên ảnh đại diện' })
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/avatars',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
    limits: {
      fileSize: 2 * 1024 * 1024, // 2MB
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
        cb(null, true);
      } else {
        cb(new BadRequestException('Chỉ chấp nhận file ảnh (jpg, png, webp)'), false);
      }
    },
  }))
  async uploadAvatar(@Request() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Vui lòng chọn file ảnh');
    const avatarUrl = `/uploads/avatars/${file.filename}`;
    const updatedUser = await this.accountService.updateAvatar(req.user.userId, avatarUrl);
    return { avatar_url: updatedUser.avatar_url };
  }

  @Post('change-password')
  @ApiOperation({ summary: 'Thay đổi mật khẩu tài khoản' })
  async changePassword(@Request() req: any, @Body() body: { old_password: string; new_password: string }) {
    return this.accountService.changePassword(req.user.userId, body.old_password, body.new_password);
  }
}
