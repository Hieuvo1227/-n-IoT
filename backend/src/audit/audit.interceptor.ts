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

      await this.auditService.createAuditLog({
        actor_id: user.userId || user.id || 'system',
        actor_name: user.full_name || user.email || 'Unknown',
        actor_role: user.role || 'Unknown',
        actor_avatar: user.avatar_url || null,
        method,
        endpoint: url,
        payload: sanitizedBody,
        status_code: statusCode,
        timestamp: new Date(),
      });
    } catch (error: any) {
      this.logger.error(`Failed to create audit log: ${error.message}`);
    }
  }
}
