import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('GlobalException');

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    
    const status = exception instanceof HttpException 
      ? exception.getStatus() 
      : 500;

    const message = exception instanceof HttpException
      ? (typeof exception.getResponse() === 'object' 
          ? (exception.getResponse() as any).message 
          : exception.message)
      : 'Internal server error';

    if (status >= 500) {
      this.logger.error(`[${request.method}] ${request.url} - Error: ${exception.message}`, exception.stack);
    }

    if (status === 403) {
      const user = (request as any).user;
      const roles = user?.roles || (user?.role ? [user.role] : ['UNAUTHENTICATED']);
      const url = request.url;
      
      this.logger.error(
        `[DEBUG 403 FIRED] URL: [${url}]. User: ${JSON.stringify(user)}. Extracted Roles: ${JSON.stringify(roles)}. Message: ${message}`
      );
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: message,
    });
  }
}
