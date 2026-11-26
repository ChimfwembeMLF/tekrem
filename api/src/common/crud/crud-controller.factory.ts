import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Post,
  Query,
  Req,
  ValidationPipe,
  type Type,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { ObjectLiteral } from 'typeorm';

import type { AccessContext } from '../access';
import { CurrentUser, UUIDParam } from '../../decorators';
import type { BaseCrudService } from './base-crud.service';
import { isGenericAction, type ResourcePolicy } from './resource-policy';

/** Entity shape the base CRUD service operates on (see base-crud.service `Row`). */
type CrudEntity = ObjectLiteral & { id: string };

export interface CrudControllerOptions<E extends CrudEntity = CrudEntity> {
  /** Kebab-case plural path, e.g. `invoice-items` (contracts/resources.md). */
  path: string;
  /** The resource's policy constant; the same object its service uses. */
  policy: ResourcePolicy;
  /** Injection token of the resource's service (the service class). */
  service: Type<BaseCrudService<E>>;
  createDto?: Type<object>;
  updateDto?: Type<object>;
}

type ParamDecorator = (target: object, key: string, index: number) => void;

function bodyPipe(expectedType: Type<object>): ValidationPipe {
  return new ValidationPipe({ expectedType, whitelist: true, transform: true });
}

/**
 * Builds the standard resource controller (contracts/api-conventions.md § Resource endpoints).
 * Only actions whose policy is a list of rules get a route: `workflow`/`none` actions have no
 * endpoint at all. The service still enforces the policy on every request.
 */
export function createCrudController<E extends CrudEntity>(
  options: CrudControllerOptions<E>,
): Type<unknown> {
  const { path, policy, service, createDto, updateDto } = options;

  @ApiTags(path)
  @ApiBearerAuth()
  @Controller(path)
  class CrudController {
    constructor(@Inject(service) readonly service: BaseCrudService<E>) {}

    @Get()
    @ApiOkResponse({
      description: 'Page of records: { data, meta } (api-conventions.md)',
    })
    list(@Req() request: Request, @CurrentUser() user: AccessContext) {
      return this.service.list(request.query as Record<string, unknown>, user);
    }

    @Get(':id')
    @ApiOkResponse({ description: 'One record; 404 if missing or not visible' })
    get(
      @UUIDParam() id: string,
      @Query('include') include: string | undefined,
      @CurrentUser() user: AccessContext,
    ) {
      return this.service.get(id, user, include);
    }

    create(body: object, user: AccessContext) {
      return this.service.create(body as never, user);
    }

    update(id: string, body: object, user: AccessContext) {
      return this.service.update(id, body as never, user);
    }

    archive(id: string, user: AccessContext) {
      return this.service.archive(id, user);
    }

    restore(id: string, user: AccessContext) {
      return this.service.restore(id, user);
    }

    remove(id: string, user: AccessContext) {
      return this.service.remove(id, user);
    }
  }

  const proto = CrudController.prototype as unknown as object;
  const route = (
    method: string,
    decorators: MethodDecorator[],
    params: ParamDecorator[],
  ) => {
    const descriptor = Object.getOwnPropertyDescriptor(proto, method);
    if (!descriptor) {
      throw new Error(`Unknown CRUD handler ${method}`);
    }
    params.forEach((decorate, index) => decorate(proto, method, index));
    decorators.forEach((decorate) => decorate(proto, method, descriptor));
    Object.defineProperty(proto, method, descriptor);
  };
  const requireDto = (
    dto: Type<object> | undefined,
    kind: string,
  ): Type<object> => {
    if (!dto) {
      throw new Error(
        `${path}: ${kind} DTO is required because the policy allows it`,
      );
    }
    return dto;
  };

  if (isGenericAction(policy.create)) {
    const dto = requireDto(createDto, 'create');
    route(
      'create',
      [Post(), ApiBody({ type: dto }), ApiCreatedResponse()],
      [Body(bodyPipe(dto)), CurrentUser()],
    );
  }
  if (isGenericAction(policy.update)) {
    const dto = requireDto(updateDto, 'update');
    route(
      'update',
      [Patch(':id'), ApiBody({ type: dto }), ApiOkResponse()],
      [UUIDParam(), Body(bodyPipe(dto)), CurrentUser()],
    );
  }
  if (isGenericAction(policy.archive)) {
    route(
      'archive',
      [Post(':id/archive'), HttpCode(HttpStatus.OK), ApiOkResponse()],
      [UUIDParam(), CurrentUser()],
    );
    route(
      'restore',
      [Post(':id/restore'), HttpCode(HttpStatus.OK), ApiOkResponse()],
      [UUIDParam(), CurrentUser()],
    );
  }
  if (isGenericAction(policy.remove)) {
    route(
      'remove',
      [Delete(':id'), HttpCode(HttpStatus.NO_CONTENT), ApiNoContentResponse()],
      [UUIDParam(), CurrentUser()],
    );
  }

  // Give each generated controller a distinct name for Nest's DI and logs.
  Object.defineProperty(CrudController, 'name', {
    value: `${path.replace(/(^|-)(\w)/g, (_m, _d, c: string) =>
      c.toUpperCase(),
    )}Controller`,
  });
  return CrudController;
}
