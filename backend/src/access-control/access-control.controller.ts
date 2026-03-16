// Controller AccessControl cung cấp API mock POST /api/test-swipe để test verifyAccess(mac_address, rfid_uid).

import { Body, Controller, Post } from '@nestjs/common';
import { AccessControlService } from './access-control.service';

class TestSwipeDto {
  mac_address: string;
  rfid_uid: string;
}

@Controller('access-control')
export class AccessControlController {
  constructor(private readonly accessControlService: AccessControlService) {}

  @Post('test-swipe')
  testSwipe(@Body() body: TestSwipeDto) {
    return this.accessControlService.verifyAccess({
      mac_address: body.mac_address,
      rfid_uid: body.rfid_uid,
    });
  }
}
