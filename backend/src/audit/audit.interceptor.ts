import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from './audit.service';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditInterceptor');

  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, user, body } = request;

    // Only log mutations
    const monitoredMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
    if (!monitoredMethods.includes(method)) {
      return next.handle();
    }

    // Skip auth routes to avoid logging passwords or sensitive tokens (unless explicitly required)
    // We can also sanitize the body if needed
    if (url.includes('/auth/login') || url.includes('/auth/reset-password')) {
       return next.handle();
    }

    const now = Date.now();

    return next.handle().pipe(
      tap({
        next: (data) => {
          const response = context.switchToHttp().getResponse();
          const statusCode = response.statusCode;
          
          this.logAction(user, method, url, body, statusCode);
        },
        error: (err) => {
          const statusCode = err.status || 500;
          this.logAction(user, method, url, body, statusCode);
        },
      }),
    );
  }

  private async logAction(user: any, method: string, url: string, body: any, statusCode: number) {
    if (!user) return; // Only log actions by authenticated users

    try {
      // Sanitize body: remove passwords etc if they exist
      const sanitizedBody = { ...body };
      delete sanitizedBody.password;
      delete sanitizedBody.confirmPassword;

      const actionDesc = this.translateAction(method, url, sanitizedBody);

      await this.auditService.createAuditLog({
        actor_id: user.userId || user.id || 'system',
        actor_name: user.full_name || user.email || 'Unknown',
        actor_role: user.roles?.map((r: any) => r.role_name).join('/') || 'Unknown',
        actor_avatar: user.avatar_url || null,
        method,
        endpoint: url,
        action_description: actionDesc,
        payload: sanitizedBody,
        status_code: statusCode,
        timestamp: new Date(),
      });
    } catch (error: any) {
      this.logger.error(`Failed to create audit log: ${error.message}`);
    }
  }

  // BỘ DỊCH NGỮ NGHĨA TỰ ĐỘNG
  private translateAction(method: string, url: string, body: any): string {
    const path = url.split('?')[0]; // Bỏ query string

    if (path.includes('/users')) {
      if (method === 'POST') return `Tạo tài khoản mới: ${body?.full_name || 'Không rõ tên'}`;
      if (method === 'PATCH') return `Cập nhật thông tin tài khoản ID: ${path.split('/').pop()}`;
      if (method === 'DELETE') return `Xóa tài khoản ID: ${path.split('/').pop()}`;
    }

    if (path.includes('/devices')) {
      if (method === 'POST') return `Đăng ký thiết bị IoT mới (MAC: ${body?.mac_address || 'Không rõ'})`;
      if (method === 'DELETE') return `Xóa thiết bị IoT khỏi hệ thống`;
      if (path.includes('/reboot-all')) return `Ra lệnh khởi động lại TOÀN BỘ cụm thiết bị IoT`;
      if (path.includes('/reboot')) return `Khởi động lại thiết bị ID: ${path.split('/')[2]}`;
      if (method === 'PATCH') return `Cập nhật thông tin thiết bị ID: ${path.split('/').pop()}`;
    }

    if (path.includes('/access-control/lockdown')) return `🔴 KÍCH HOẠT CHẾ ĐỘ DỪNG KHẨN CẤP (LOCKDOWN)`;
    if (path.includes('/access-control/unlock')) return `🟢 Gỡ bỏ chế độ Dừng khẩn cấp`;

    if (path.includes('/zones')) {
      if (method === 'POST') return `Tạo khu vực mới: ${body?.zone_name || body?.name || 'Không rõ tên'}`;
      if (method === 'PATCH') return `Cập nhật cấu hình khu vực`;
      if (method === 'DELETE') return `Xóa khu vực ID: ${path.split('/').pop()}`;
    }
    
    if (path.includes('/departments')) {
      if (method === 'POST') return `Tạo phòng ban mới: ${body?.name || 'Không rõ tên'}`;
      if (method === 'PATCH') return `Cập nhật phòng ban ID: ${path.split('/').pop()}`;
      if (method === 'DELETE') return `Xóa phòng ban ID: ${path.split('/').pop()}`;
    }

    // Fallback
    return `${method} ${path}`;
  }
}
