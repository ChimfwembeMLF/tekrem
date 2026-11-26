import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';

import type { AccessContext } from '../../common/access';
import { CurrentUser, UUIDParam } from '../../decorators';
import { UnreadCountDto, UpdateNotificationDto } from './dtos/notification.dto';
import { NotificationsResourceService } from './notifications-resource.service';

/** The current user's notifications (resources.md: owner-scoped). */
@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsResourceService) {}

  @Get()
  @ApiOkResponse({ description: 'Page of the caller’s notifications' })
  list(@Req() request: Request, @CurrentUser() user: AccessContext) {
    return this.service.list(request.query as Record<string, unknown>, user);
  }

  @Get('unread-count')
  @ApiOkResponse({ type: UnreadCountDto })
  unreadCount(@CurrentUser() user: AccessContext) {
    return this.service.unreadCount(user);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: '{ updated: number }' })
  readAll(@CurrentUser() user: AccessContext) {
    return this.service.markAllRead(user);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Mark one notification read/unread' })
  markRead(
    @UUIDParam() id: string,
    @Body() dto: UpdateNotificationDto,
    @CurrentUser() user: AccessContext,
  ) {
    return this.service.markRead(id, user, dto.read);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@UUIDParam() id: string, @CurrentUser() user: AccessContext) {
    return this.service.remove(id, user);
  }
}
