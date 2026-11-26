import { ApiProperty } from '@nestjs/swagger';

import { PageMetaDto } from './page-meta.dto';

/** List envelope `{ data, meta }` (contracts/api-conventions.md). */
export class PageDto<T> {
  @ApiProperty({ isArray: true })
  readonly data: T[];

  @ApiProperty({ type: () => PageMetaDto })
  readonly meta: PageMetaDto;

  constructor(data: T[], meta: PageMetaDto) {
    this.data = data;
    this.meta = meta;
  }
}
