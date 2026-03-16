import { Module } from '@nestjs/common';
import { AlertWebsocketGateway } from './alert.gateway';

@Module({
  providers: [AlertWebsocketGateway],
  exports: [AlertWebsocketGateway],
})
export class WebsocketModule {}
