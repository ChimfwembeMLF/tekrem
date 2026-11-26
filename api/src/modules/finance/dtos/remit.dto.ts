import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

/** Body of POST /finance/remittances (ports `finance_remit`). */
export class RemitDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The due finance_ledger entry to settle.',
  })
  @IsUUID()
  entryId: string;

  @ApiProperty({ description: 'Bank payment reference for the remittance.' })
  @IsString()
  @IsNotEmpty()
  reference: string;
}
