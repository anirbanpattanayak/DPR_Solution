import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Response } from 'express';

/**
 * Consistent error response structure for the policy module.
 * Ensures all errors follow { message, code, timestamp } format.
 */
@Catch(HttpException)
export class PolicyExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PolicyExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    const message = typeof exceptionResponse === 'string'
      ? exceptionResponse
      : (exceptionResponse as Record<string, unknown>).message ?? exception.message;

    this.logger.warn(`Policy error [${status}]: ${Array.isArray(message) ? message.join(', ') : message}`);

    response.status(status).json({
      success: false,
      message: Array.isArray(message) ? message[0] : message,
      code: `POLICY_${status}`,
      errors: Array.isArray(message) ? message : undefined,
      timestamp: new Date().toISOString(),
    });
  }
}
