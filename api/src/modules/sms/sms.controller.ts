import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Access } from '../../decorators';
import { SendSmsDto } from './dtos/send-sms.dto';
import { SmsService } from './sms.service';

/** Admin manual / bulk SMS sending via the Trinolux gateway. */
@ApiTags('sms')
@ApiBearerAuth()
@Controller('sms')
export class SmsController {
  constructor(private readonly sms: SmsService) {}

  /** Send an ad-hoc message to one or more recipients. Admin only. */
  @Post('send')
  @Access('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    schema: {
      properties: {
        ok: { type: 'boolean' },
        sent: { type: 'number' },
        failed: { type: 'number' },
        duplicates: { type: 'number' },
        messageIds: { type: 'array', items: { type: 'number' } },
        message: { type: 'string' },
      },
    },
  })
  async send(@Body() dto: SendSmsDto) {
    const result =
      dto.deduplicate && !dto.scheduleAt
        ? await this.sms.sendBulk(dto.to, dto.message, {
            messageType: dto.messageType,
            deduplicate: true,
          })
        : await this.sms.send(dto.to, dto.message, {
            messageType: dto.messageType,
            scheduleAt: dto.scheduleAt,
          });
    return {
      ok: result.ok,
      sent: result.sent,
      failed: result.failed,
      duplicates: result.duplicates,
      messageIds: result.messageIds,
      message: result.message,
    };
  }
}
