/** React Query hooks for the agile board. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError } from "@/lib/api-client";

import { fetchBoard, fetchTaskComments } from "../api";

/** Loads a project's board and exposes `run`, which executes an api mutation then refetches. */
export function useAgile(projectId: string) {
  const queryClient = useQueryClient();
  const board = useQuery({
    queryKey: ["agile", projectId],
    queryFn: () => fetchBoard(projectId),
  });
  const run = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agile", projectId] });
      queryClient.invalidateQueries({ queryKey: ["project-ws", projectId] });
    },
    onError: (error: unknown) =>
      toast.error(error instanceof ApiError ? error.message : "Could not save"),
  });
  return { data: board.data, isLoading: board.isLoading, run: run.mutate };
}

export function useTaskComments(taskId: string | null) {
  return useQuery({
    queryKey: ["comments", taskId],
    enabled: !!taskId,
    queryFn: () => fetchTaskComments(taskId as string),
  });
}
