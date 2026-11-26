/** Agile board requests, composed from the generic record endpoints. */
import { listRecords } from "@/features/records";

import type { Board, Epic, Release, Sprint, Task, TaskComment } from "../types";

/** Loads the whole board for a project (tasks, epics, sprints, releases) in parallel. */
export async function fetchBoard(projectId: string): Promise<Board> {
  const [tasks, epics, sprints, releases] = await Promise.all([
    listRecords<Task>("tasks", { projectId, sort: "position", order: "ASC", take: 1000 }),
    listRecords<Epic>("epics", { projectId, sort: "createdAt", order: "ASC", take: 1000 }),
    listRecords<Sprint>("sprints", { projectId, sort: "createdAt", order: "ASC", take: 1000 }),
    listRecords<Release>("releases", { projectId, sort: "createdAt", order: "ASC", take: 1000 }),
  ]);
  return {
    tasks: tasks.data,
    epics: epics.data,
    sprints: sprints.data,
    releases: releases.data,
  };
}

/** Comments on one task, oldest first. */
export async function fetchTaskComments(taskId: string): Promise<TaskComment[]> {
  const page = await listRecords<TaskComment>("task-comments", {
    taskId,
    sort: "createdAt",
    order: "ASC",
    take: 1000,
  });
  return page.data;
}
