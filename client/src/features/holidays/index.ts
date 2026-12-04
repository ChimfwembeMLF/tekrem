import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface Holiday {
  id: string;
  date: string;
  name: string;
}

export const holidaysOptions = queryOptions({
  queryKey: ["holidays"],
  queryFn: () => apiClient.get<Holiday[]>("/holidays"),
  staleTime: 5 * 60 * 1000,
});

export function useHolidays() {
  return useQuery(holidaysOptions);
}

export function useAddHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { date: string; name: string }) => apiClient.post<Holiday>("/holidays", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}

export function useRemoveHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/holidays/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}
