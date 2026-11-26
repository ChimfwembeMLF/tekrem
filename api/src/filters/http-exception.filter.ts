import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

/** Error body defined in contracts/api-conventions.md § Errors. */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

const INTERNAL_ERROR = 'Internal Server Error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const path = httpAdapter.getRequestUrl(ctx.getRequest()) as string;

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = INTERNAL_ERROR;
    let message: string | string[] = INTERNAL_ERROR;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        message = response;
        error = exception.name;
      } else {
        const body = response as {
          message?: string | string[];
          error?: string;
        };
        message = body.message ?? exception.message;
        error = body.error ?? exception.message;
      }
    }

    if (statusCode >= 500) {
      // Details go to the log only; the client gets a generic message.
      this.logger.error(
        `${path} → ${statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
      error = INTERNAL_ERROR;
      message = INTERNAL_ERROR;
    }

    const body: ApiErrorBody = {
      statusCode,
      error,
      message,
      path,
      timestamp: new Date().toISOString(),
    };
    httpAdapter.reply(ctx.getResponse(), body, statusCode);
  }
}
