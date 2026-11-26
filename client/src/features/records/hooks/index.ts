/** React Query hooks for the generic CRUD resources. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ListQuery } from "@/lib/api-types";

import {
  archiveRecord,
  createRecord,
  deleteRecord,
  listRecords,
  lookupRecords,
  restoreRecord,
  updateRecord,
} from "../api";
import { resourceConfig, type ResourceKey } from "../registry";
import type { LookupRow, RecordRow } from "../types";

/** React Query key for one resource's lists (any query). */
export const recordsKey = (resource: ResourceKey) => ["records", resource] as const;

export function useResourceList<T extends { id: string } = RecordRow>(
  resource: ResourceKey,
  query?: ListQuery,
) {
  return useQuery({
    queryKey: [...recordsKey(resource), query ?? {}],
    queryFn: () => listRecords<T>(resource, query),
  });
}

/** id + label pairs for a select input. Uses the resource's registry label column by default. */
export function useLookup(resource: ResourceKey, labelColumn?: string, enabled = true) {
  const label = labelColumn ?? resourceConfig(resource).labelColumn;
  return useQuery({
    queryKey: ["lookup", resource, label],
    enabled,
    queryFn: (): Promise<LookupRow[]> => lookupRecords(resource, label),
  });
}

/** create / update / archive / restore / remove, each invalidating the resource's lists. */
export function useResourceMutations(resource: ResourceKey) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: recordsKey(resource) });
    queryClient.invalidateQueries({ queryKey: ["lookup", resource] });
  };

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => createRecord(resource, body),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      updateRecord(resource, id, body),
    onSuccess: invalidate,
  });
  const archive = useMutation({
    mutationFn: (id: string) => archiveRecord(resource, id),
    onSuccess: invalidate,
  });
  const restore = useMutation({
    mutationFn: (id: string) => restoreRecord(resource, id),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteRecord(resource, id),
    onSuccess: invalidate,
  });

  return { create, update, archive, restore, remove };
}
