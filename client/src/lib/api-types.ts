/**
 * Wire types shared by every feature, mirroring the api contracts
 * (client/specs/002-remove-supabase/contracts/api-conventions.md).
 */

export interface PageMeta {
  page: number;
  take: number;
  itemCount: number;
  pageCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/** List envelope returned by every `GET /<resource>`. */
export interface PageDto<T> {
  data: T[];
  meta: PageMeta;
}

/** Operator filters: `field[in]=a,b`, `field[gte]=…`, `field[lte]=…`. */
export interface FilterOperators {
  in?: readonly string[];
  gte?: string | number;
  lte?: string | number;
}

export type QueryValue =
  string | number | boolean | readonly string[] | FilterOperators | null | undefined;

export type QueryParams = Record<string, QueryValue>;

/** Standard list query (api-conventions.md § List query) plus equality/operator filters. */
export interface ListQuery extends QueryParams {
  page?: number;
  take?: number;
  sort?: string;
  order?: "ASC" | "DESC";
  q?: string;
  archived?: "false" | "true" | "all";
  fields?: readonly string[];
  include?: readonly string[];
}

/** Error body produced by the api's exception filter. */
export interface ApiErrorBody {
  statusCode: number;
  error?: string;
  message: string | string[];
  path?: string;
  timestamp?: string;
}
