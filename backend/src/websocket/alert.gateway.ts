import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*', // Trong thực tế nên giới hạn lại 'http://localhost:3000'
  },
})
export class AlertWebsocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AlertWebsocketGateway.name);

  afterInit() {
    this.logger.log('AlertWebsocketGateway initialized');
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected to AlertWebsocketGateway: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected from AlertWebsocketGateway: ${client.id}`);
  }

  // Hàm để phát sự kiện truy cập thời gian thực
  broadcastLiveAccess(data: any) {
    this.server.emit('live-access', data);
  }

  // Hàm để phát cảnh báo an ninh
  broadcastSecurityAlert(data: any) {
    this.server.emit('security-alert', data);
  }
}
