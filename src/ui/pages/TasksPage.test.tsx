import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TaskRepository } from "../../data/tasks";
import type { RealityTask } from "../../domain/tasks";
import { TasksPage } from "./TasksPage";

function task(overrides: Partial<RealityTask> = {}): RealityTask {
  return {
    id: "task-1",
    title: "练习长音",
    description: "十分钟，记录呼吸感受。",
    category: "practice",
    priority: "medium",
    status: "pending",
    createdAt: "2026-09-06T01:00:00.000Z",
    updatedAt: "2026-09-06T01:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

function repository(records: RealityTask[] = []): TaskRepository {
  return {
    list: vi.fn(async () => records),
    create: vi.fn(async (input) => task({ ...input, id: "task-new", description: input.description ?? null })),
    complete: vi.fn(async (id) => task({ id, status: "completed", completedAt: "2026-09-06T02:00:00.000Z" })),
  };
}

describe("Reality Tasks", () => {
  it("shows an empty state, validates a blank title, and creates a task with optional fields", async () => {
    const user = userEvent.setup();
    const repo = repository();
    render(<TasksPage repository={repo} />);
    expect(await screen.findByText("暂无任务")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "创建任务" }));
    await user.type(screen.getByLabelText(/标题/), "   ");
    await user.click(screen.getByRole("button", { name: "保存任务" }));
    expect(repo.create).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText(/标题/));
    await user.type(screen.getByLabelText(/标题/), "  练习长音  ");
    await user.type(screen.getByLabelText("描述"), "十分钟，记录呼吸感受。");
    await user.selectOptions(screen.getByLabelText("分类"), "practice");
    await user.selectOptions(screen.getByLabelText("优先级"), "high");
    await user.click(screen.getByRole("button", { name: "保存任务" }));
    expect(await screen.findByRole("heading", { name: "练习长音" })).toBeInTheDocument();
    expect(repo.create).toHaveBeenCalledWith({
      title: "练习长音", description: "十分钟，记录呼吸感受。", category: "practice", priority: "high",
    });
    expect(screen.getByText("十分钟，记录呼吸感受。")).toBeInTheDocument();
  });

  it("filters pending/completed/archived tasks and updates only after completion is saved", async () => {
    const user = userEvent.setup();
    const repo = repository([
      task(),
      task({ id: "task-2", title: "复习德语", status: "completed", completedAt: "2026-09-06T02:00:00.000Z" }),
      task({ id: "task-3", title: "旧计划", status: "archived" }),
    ]);
    let resolveComplete!: (value: RealityTask) => void;
    vi.mocked(repo.complete).mockReturnValue(new Promise((resolve) => { resolveComplete = resolve; }));
    render(<TasksPage repository={repo} />);
    expect(await screen.findByRole("heading", { name: "旧计划" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "完成任务：旧计划" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /进行中/ }));
    expect(screen.queryByRole("heading", { name: "复习德语" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "旧计划" })).not.toBeInTheDocument();
    const complete = screen.getByRole("button", { name: "完成任务：练习长音" });
    await user.dblClick(complete);
    expect(repo.complete).toHaveBeenCalledTimes(1);
    expect(complete).toBeDisabled();
    expect(screen.getByRole("heading", { name: "练习长音" })).toBeInTheDocument();
    await act(async () => resolveComplete(task({ status: "completed", completedAt: "2026-09-06T02:00:00.000Z" })));
    expect(await screen.findByText("暂无进行中的任务")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /已完成/ }));
    expect(screen.getByRole("heading", { name: "练习长音" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "复习德语" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /完成任务：/ })).not.toBeInTheDocument();
  });

  it("retains form input and task state after failed writes, allowing a retry", async () => {
    const user = userEvent.setup();
    const repo = repository([task()]);
    vi.mocked(repo.create).mockRejectedValueOnce(new Error("storage unavailable"));
    vi.mocked(repo.complete).mockRejectedValueOnce(new Error("storage unavailable"));
    render(<TasksPage repository={repo} />);
    await screen.findByRole("heading", { name: "练习长音" });
    await user.click(screen.getByRole("button", { name: "完成任务：练习长音" }));
    expect(await screen.findByText("任务未能完成")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "完成任务：练习长音" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "创建任务" }));
    await user.type(screen.getByLabelText(/标题/), "整理书桌");
    await user.click(screen.getByRole("button", { name: "保存任务" }));
    expect(await screen.findByText("任务未能保存")).toBeInTheDocument();
    expect(screen.getByLabelText(/标题/)).toHaveValue("整理书桌");
    await user.click(screen.getByRole("button", { name: "保存任务" }));
    expect(await screen.findByRole("heading", { name: "整理书桌" })).toBeInTheDocument();
  });

  it("distinguishes load failure from an empty list and retries loading", async () => {
    const user = userEvent.setup();
    const repo = repository([task()]);
    vi.mocked(repo.list).mockRejectedValueOnce(new Error("storage unavailable"));
    render(<TasksPage repository={repo} />);
    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("任务未能载入");
    expect(screen.queryByText("暂无任务")).not.toBeInTheDocument();
    await user.click(within(error).getByRole("button", { name: "重试" }));
    expect(await screen.findByRole("heading", { name: "练习长音" })).toBeInTheDocument();
    expect(screen.queryByText("任务未能载入")).not.toBeInTheDocument();
  });

  it("loads saved tasks again when the page is remounted", async () => {
    const repo = repository([task({ status: "completed", completedAt: "2026-09-06T02:00:00.000Z" })]);
    const first = render(<TasksPage repository={repo} />);
    await screen.findByRole("heading", { name: "练习长音" });
    first.unmount();
    render(<TasksPage repository={repo} />);
    expect(await screen.findByRole("heading", { name: "练习长音" })).toBeInTheDocument();
    await waitFor(() => expect(repo.list).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("button", { name: /完成任务：/ })).not.toBeInTheDocument();
  });
});
