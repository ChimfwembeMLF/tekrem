import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

/**
 * Patch of integration settings keyed by registry key (e.g. `sms.apiKey`). A string sets the
 * value; `null` clears the DB override (reverts to env); `''` on a secret keeps it unchanged.
 * Unknown keys and non-string values are ignored server-side.
 */
export class UpdateIntegrationsDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string', nullable: true },
    example: { 'sms.senderId': 'Tekrem', 'sms.apiKey': 'trx_live_…' },
  })
  @IsObject()
  settings: Record<string, string | null>;
}
