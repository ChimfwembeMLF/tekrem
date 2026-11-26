/** Request functions for the generic CRUD resources. The only HTTP entry point is apiClient. */
import { apiClient } from "@/lib/api-client";
import type { ListQuery, PageDto } from "@/lib/api-types";

import { resourceConfig, type ResourceKey } from "../registry";
import type { LookupRow, RecordRow } from "../types";

const base = (resource: ResourceKey) => `/${resourceConfig(resource).path}`;

export function listRecords<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  query?: ListQuery,
): Promise<PageDto<T>> {
  return apiClient.get<PageDto<T>>(base(resource), query);
}

export function getRecord<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  id: string,
  query?: ListQuery,
): Promise<T> {
  return apiClient.get<T>(`${base(resource)}/${id}`, query);
}

export function createRecord<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  body: Record<string, unknown>,
): Promise<T> {
  return apiClient.post<T>(base(resource), body);
}

export function updateRecord<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  id: string,
  body: Record<string, unknown>,
): Promise<T> {
  return apiClient.patch<T>(`${base(resource)}/${id}`, body);
}

export function archiveRecord<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  id: string,
): Promise<T> {
  return apiClient.post<T>(`${base(resource)}/${id}/archive`);
}

export function restoreRecord<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  id: string,
): Promise<T> {
  return apiClient.post<T>(`${base(resource)}/${id}/restore`);
}

export function deleteRecord(resource: ResourceKey, id: string): Promise<void> {
  return apiClient.delete(`${base(resource)}/${id}`);
}

/** id + label column only, for select inputs (fields=id,<label>). */
export async function lookupRecords(
  resource: ResourceKey,
  labelColumn: string,
): Promise<LookupRow[]> {
  const page = await apiClient.get<PageDto<LookupRow>>(base(resource), {
    fields: ["id", labelColumn],
    sort: labelColumn,
    order: "ASC",
    take: 1000,
  });
  return page.data;
}
