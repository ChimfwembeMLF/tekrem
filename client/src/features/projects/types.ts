/** Camelcase row types for the agile board (subset of the api task/epic/sprint/release DTOs). */
export interface Task {
  id: string;
  projectId: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigneeId: string | null;
  dueDate: string | null;
  estimatedHours: string | null;
  loggedHours: string | null;
  position: number;
  phaseId: string | null;
  epicId: string | null;
  sprintId: string | null;
  releaseId: string | null;
  issueType: string;
  storyPoints: number | null;
  labels: string[];
}

export interface Epic {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  color: string;
  status: string;
}

export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal: string | null;
  startDate: string | null;
  endDate: string | null;
  status: string;
}

export interface Release {
  id: string;
  projectId: string;
  version: string;
  name: string | null;
  notes: string | null;
  releaseDate: string | null;
  status: string;
}

/** A user-defined column on a project's board. `colKey` is stored in `task.status`. */
export interface BoardColumn {
  id: string;
  projectId: string;
  name: string;
  colKey: string;
  position: number;
  /** "todo" | "active" | "done" — "done" columns count toward completion metrics. */
  category: string;
  color: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  body: string;
  createdBy: string | null;
  createdAt: string;
}

export interface Board {
  tasks: Task[];
  epics: Epic[];
  sprints: Sprint[];
  releases: Release[];
  columns: BoardColumn[];
}
