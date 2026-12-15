import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const BOARD_COLUMN_CATEGORIES = ['todo', 'active', 'done'] as const;

export class CreateBoardColumnDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId: string;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  name: string;

  @ApiPropertyOptional({
    description: 'Stable slug; generated from the name when omitted.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  colKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  position?: number;

  @ApiPropertyOptional({ enum: BOARD_COLUMN_CATEGORIES })
  @IsOptional()
  @IsIn(BOARD_COLUMN_CATEGORIES as unknown as string[])
  category?: string;

  @ApiPropertyOptional({
    description: 'CSS color for the column dot, e.g. #10b981.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  color?: string;
}

export class UpdateBoardColumnDto extends PartialType(CreateBoardColumnDto) {}
