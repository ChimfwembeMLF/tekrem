import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const PROJECT_MEMBER_ROLES = [
  'lead',
  'developer',
  'designer',
  'reviewer',
  'qa',
  'member',
] as const;

export class CreateProjectMemberDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ enum: PROJECT_MEMBER_ROLES })
  @IsOptional()
  @IsIn(PROJECT_MEMBER_ROLES as unknown as string[])
  role?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  allocationPct?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class UpdateProjectMemberDto extends PartialType(
  CreateProjectMemberDto,
) {}
