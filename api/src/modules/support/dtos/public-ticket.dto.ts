import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { PriorityLevel } from '../../../constants';

/** Anonymous ticket submission from the embeddable support widget (no auth). */
export class CreatePublicTicketDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiProperty()
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  subject: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: PriorityLevel })
  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;

  /** Identifier of the embedding system (the widget's data-source). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  source?: string;
}

/** Free-text support message to be structured into a draft ticket by AI. */
export class AssistSupportDto {
  @ApiProperty()
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  text: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;
}

/** Anonymous status lookup: ticket reference + the email it was submitted with. */
export class LookupPublicTicketDto {
  @ApiProperty({ example: 'TKT-2026-000123' })
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  reference: string;

  @ApiProperty()
  @IsEmail()
  @MaxLength(255)
  email: string;
}
