import { Module, Global } from '@nestjs/common';
import { AlertWebsocketGateway } from './alert.gateway';

@Global()
@Module({
  providers: [AlertWebsocketGateway],
  exports: [AlertWebsocketGateway],
})
export class WebsocketModule {}
