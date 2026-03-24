import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  transports: ['polling', 'websocket'],
})
export class AlertWebsocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(private readonly configService: ConfigService) {}

  private readonly logger = new Logger(AlertWebsocketGateway.name);

  afterInit() {
    this.logger.log(`AlertWebsocketGateway initialized with CORS origin: ${this.configService.get('FRONTEND_URL')}`);
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected to AlertWebsocketGateway: ${client.id}`);
    
    // Check if user is authenticated via handshake query/auth
    const userId = client.handshake.auth.userId || client.handshake.query.userId;
    if (userId) {
      client.join(`user_${userId}`);
      this.logger.log(`Client ${client.id} joined room user_${userId}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected from AlertWebsocketGateway: ${client.id}`);
  }

  // Cài đặt phòng theo userId
  joinUserRoom(client: Socket, userId: string) {
    client.join(`user_${userId}`);
    this.logger.log(`Manual join: Client ${client.id} -> user_${userId}`);
  }

  // Hàm để phát sự kiện truy cập thời gian thực
  broadcastLiveAccess(data: any) {
    this.server.emit('live-access', data);
  }

  // Hàm để phát cảnh báo an ninh
  broadcastSecurityAlert(data: any) {
    this.server.emit('security-alert', data);
  }

  // Hàm để báo trạng thái LOCKDOWN toàn hệ thống
  broadcastLockdown(locked: boolean) {
    this.server.emit('system-lockdown', { locked });
  }

  // Hàm để phát sự kiện yêu cầu từ thiết bị (Live Monitor)
  emitLiveDeviceRequest(data: any) {
    if (this.server) {
      this.server.emit('live-device-request', data);
    } else {
      this.logger.warn('Cannot emit live-device-request: WebSocket server not initialized');
    }
  }
}
