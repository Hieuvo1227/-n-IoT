// NestJS WebSocket Gateway phát sự kiện live-feed và critical-alert tới Frontend Dashboard.

import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

// Cho phép mọi origin kết nối (dùng CORS của socket.io)
@WebSocketGateway({
  cors: {
    origin: true,
    credentials: true,
  },
  transports: ['polling', 'websocket'],
})
export class LiveGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LiveGateway.name);

  afterInit() {
    this.logger.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Phát sự kiện live-feed tới tất cả client đang kết nối.
   * Được gọi từ AccessControlService sau mỗi lần kiểm tra thẻ.
   */
  emitLiveFeed(payload: {
    user_id: string | null;
    user_name: string | null;
    avatar_url?: string | null;
    device_id: string;
    zone_name: string | null;
    status: 'GRANTED' | 'DENIED';
    deny_reason?: string;
    risk_score: number;
    timestamp: string;
  }) {
    this.server.emit('live-feed', payload);
  }

  /**
   * Phát sự kiện critical-alert tới tất cả client đang kết nối.
   * Kích hoạt khi risk_score >= 75.
   */
  emitCriticalAlert(payload: {
    user_id: string | null;
    device_id: string;
    zone_name: string | null;
    risk_score: number;
    factors: { type: string; score: number; detail?: string }[];
    timestamp: string;
  }) {
    this.server.emit('critical-alert', payload);
  }

  /**
   * Endpoint test: client có thể gửi 'ping' để kiểm tra kết nối.
   */
  @SubscribeMessage('ping')
  handlePing(@MessageBody() data: any) {
    this.logger.log('Received ping:', data);
    return { event: 'pong', data: 'Connection OK' };
  }
}
