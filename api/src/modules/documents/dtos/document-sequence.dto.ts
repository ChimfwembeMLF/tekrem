import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateSequenceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(12)
  prefix?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  padding?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  nextNumber?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  resetYearly?: boolean;
}
