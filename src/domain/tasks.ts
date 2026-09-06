export type TaskStatus = "pending" | "completed" | "archived";
export type TaskPriority = "low" | "medium" | "high";
export type TaskCategory = "practice" | "study" | "life" | "finance" | "health" | "other";

export interface RealityTask {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  priority?: TaskPriority;
  category?: TaskCategory;
}
