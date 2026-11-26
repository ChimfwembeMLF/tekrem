import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class OnboardDto {
  @ApiProperty()
  @IsString()
  fullName: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  salary: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  annualLeaveDays: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  jobTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  hireDate?: string;
}

export class EmploymentDto {
  @ApiProperty({ enum: ['active', 'terminated'] })
  @IsIn(['active', 'terminated'])
  status: string;
}

export class LinkEmployeeDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;
}

export class LogTimeDto {
  @ApiProperty()
  @IsDateString()
  workDate: string;

  @ApiProperty()
  @IsNumber()
  hours: number;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  taskId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  billable?: boolean;
}

export class ReviewWeekDto {
  @ApiProperty({ enum: ['approved', 'returned'] })
  @IsIn(['approved', 'returned'])
  decision: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class RequestLeaveDto {
  @ApiProperty()
  @IsString()
  leaveType: string;

  @ApiProperty()
  @IsDateString()
  startDate: string;

  @ApiProperty()
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ReviewLeaveDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsIn(['approved', 'rejected'])
  decision: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
