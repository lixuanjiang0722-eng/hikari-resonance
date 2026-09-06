import { invoke } from "@tauri-apps/api/core";
import type { CreateTaskInput, RealityTask } from "../domain/tasks";

export interface TaskRepository {
  list(): Promise<RealityTask[]>;
  create(input: CreateTaskInput): Promise<RealityTask>;
  complete(taskId: string): Promise<RealityTask>;
}

export const taskRepository: TaskRepository = {
  list: () => invoke<RealityTask[]>("list_reality_tasks"),
  create: (input) => invoke<RealityTask>("create_reality_task", { input }),
  complete: (taskId) => invoke<RealityTask>("complete_reality_task", { taskId }),
};
