import { Controller, Post, UseGuards, Request } from '@nestjs/common';
import { MockDataService } from './mock-data.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('mock-data')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MockDataController {
  constructor(private readonly mockDataService: MockDataService) {}

  @Post('generate')
  @Roles('SUPER_ADMIN')
  async generate(@Request() req: any) {
    return this.mockDataService.generateAll(req.user.userId);
  }
}
