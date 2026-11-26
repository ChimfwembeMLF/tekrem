export interface PageMetaDtoParameters {
  /** Only the page number and size are needed to compute paging metadata. */
  pageOptionsDto: { page?: number; take?: number };
  itemCount: number;
}
