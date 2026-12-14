import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateProjectDocumentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  content?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  position?: number;
}

export class UpdateProjectDocumentDto extends PartialType(
  CreateProjectDocumentDto,
) {}

export class GenerateProjectDocsDto {
  @ApiPropertyOptional({
    description: 'Optional free-text to steer the generated documentation.',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  instructions?: string | null;
}

export class ConnectGithubDto {
  @ApiProperty({ description: 'GitHub repository URL or owner/repo.' })
  @IsString()
  repoUrl: string;
}
