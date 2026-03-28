import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditLogInterceptor.name);

  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, user } = request;

    // Only log mutations
    const monitoredMethods = ['POST', 'PATCH', 'PUT', 'DELETE'];
    if (!monitoredMethods.includes(method)) {
      return next.handle();
    }

    return next.handle().pipe(
      tap({
        next: (data) => {
          const response = context.switchToHttp().getResponse();
          const statusCode = response.statusCode;

          if (user) {
            this.auditService.createAuditLog({
              actor_id: user.userId || user.id,
              actor_name: user.fullName || user.username || 'Unknown',
              actor_role: user.roles?.map((r: any) => r.role_name).join('/') || 'GUEST',
              method,
              endpoint: url,
              payload: body,
              status_code: statusCode,
            }).catch(err => this.logger.error(`Failed to save audit log: ${err.message}`));
          }
        },
      }),
    );
  }
}
