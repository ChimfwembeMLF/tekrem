import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID } from 'class-validator';

/** task-comments have no update endpoint (resources.md); `createdBy` is set by the server. */
export class CreateTaskCommentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  taskId: string;

  @ApiProperty()
  @IsString()
  body: string;
}
