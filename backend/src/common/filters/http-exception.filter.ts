import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpException');

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();

    if (exception instanceof ForbiddenException) {
      const user = (request as any).user;
      const role = user?.role || 'UNAUTHENTICATED';
      const url = request.url;
      
      this.logger.error(
        `FORBIDDEN ACCESS ATTEMPT: User Role [${JSON.stringify(role)}] accessing URL [${url}]. ` +
        `Trace ID: ${Date.now()}`
      );
    }

    const exceptionResponse = exception.getResponse();
    const message = typeof exceptionResponse === 'object' && (exceptionResponse as any).message
      ? (exceptionResponse as any).message
      : exception.message;

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: message,
    });
  }
}
