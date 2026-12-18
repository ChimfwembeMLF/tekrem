import {
  BadRequestException,
  ConflictException,
  Logger,
  ServiceUnavailableException,
  type ArgumentsHost,
} from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';

import { AllExceptionsFilter } from './http-exception.filter';

function run(exception: unknown) {
  const reply = jest.fn();
  const adapterHost = {
    httpAdapter: { reply, getRequestUrl: () => '/api/v1/things' },
  } as unknown as HttpAdapterHost;
  const host = {
    switchToHttp: () => ({ getRequest: () => ({}), getResponse: () => ({}) }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter(adapterHost).catch(exception, host);
  const [, body, status] = reply.mock.calls[0];
  return { body, status };
}

describe('AllExceptionsFilter (contracts/api-conventions.md § Errors)', () => {
  beforeAll(() => jest.spyOn(Logger.prototype, 'error').mockImplementation());

  it('keeps every validation message as an array on 400', () => {
    const { body, status } = run(
      new BadRequestException([
        'email must be an email',
        'password is too short',
      ]),
    );
    expect(status).toBe(400);
    expect(body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: ['email must be an email', 'password is too short'],
      path: '/api/v1/things',
    });
    expect(typeof body.timestamp).toBe('string');
  });

  it('returns a business-rule message as a string on 409', () => {
    const { body, status } = run(
      new ConflictException('Week is locked for review'),
    );
    expect(status).toBe(409);
    expect(body).toMatchObject({
      statusCode: 409,
      error: 'Conflict',
      message: 'Week is locked for review',
    });
  });

  it('hides internal error details on 500', () => {
    const { body, status } = run(new Error('relation "x" does not exist'));
    expect(status).toBe(500);
    expect(body).toMatchObject({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Internal Server Error',
    });
  });

  it('passes through a deliberate 5xx HttpException message to the client', () => {
    const { body, status } = run(
      new ServiceUnavailableException(
        'AI provider groq failed (413): too large',
      ),
    );
    expect(status).toBe(503);
    expect(body).toMatchObject({
      statusCode: 503,
      error: 'Service Unavailable',
      message: 'AI provider groq failed (413): too large',
    });
  });

  it('has no success flag (not part of the contract)', () => {
    expect(run(new ConflictException('x')).body).not.toHaveProperty('success');
  });
});
