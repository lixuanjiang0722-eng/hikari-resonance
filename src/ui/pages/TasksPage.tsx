import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { taskRepository, type TaskRepository } from "../../data/tasks";
import type {
  RealityTask,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from "../../domain/tasks";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Panel,
  Select,
  Tabs,
  Textarea,
} from "../components";
import "./TasksPage.css";

type TaskFilter = "all" | "pending" | "completed";

const categoryLabels: Record<TaskCategory, string> = {
  practice: "练习",
  study: "学习",
  life: "生活",
  finance: "财务",
  health: "健康",
  other: "其他",
};

const priorityLabels: Record<TaskPriority, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

const statusLabels: Record<TaskStatus, string> = {
  pending: "待完成",
  completed: "已完成",
  archived: "已归档",
};

const emptyTitles: Record<TaskFilter, string> = {
  all: "暂无任务",
  pending: "暂无进行中的任务",
  completed: "暂无已完成的任务",
};

function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(timestamp));
}

export function TasksPage({
  repository = taskRepository,
}: {
  repository?: TaskRepository;
}) {
  const formId = useId();
  const [tasks, setTasks] = useState<RealityTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TaskCategory>("other");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [titleError, setTitleError] = useState<string>();
  const [createError, setCreateError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState<Set<string>>(new Set());
  const [completionErrors, setCompletionErrors] = useState<Set<string>>(new Set());
  const [announcement, setAnnouncement] = useState("");
  const createLock = useRef(false);
  const completionLocks = useRef(new Set<string>());
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    void repository.list().then(
      (storedTasks) => {
        if (active) {
          setTasks(storedTasks);
          setLoading(false);
        }
      },
      () => {
        if (active) {
          setLoadError(true);
          setLoading(false);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [repository, loadAttempt]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("other");
    setPriority("medium");
    setTitleError(undefined);
    setCreateError(false);
  }

  function closeForm() {
    if (createLock.current) return;
    resetForm();
    setFormOpen(false);
    createButtonRef.current?.focus();
  }

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createLock.current) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("请输入任务标题。");
      titleInputRef.current?.focus();
      return;
    }

    createLock.current = true;
    setSaving(true);
    setTitleError(undefined);
    setCreateError(false);
    try {
      const task = await repository.create({
        title: trimmedTitle,
        description: description.trim() || null,
        category,
        priority,
      });
      setTasks((current) => [task, ...current]);
      setFilter("all");
      resetForm();
      setFormOpen(false);
      setAnnouncement(`已创建任务：${task.title}`);
      createButtonRef.current?.focus();
    } catch {
      setCreateError(true);
    } finally {
      createLock.current = false;
      setSaving(false);
    }
  }

  async function completeTask(taskId: string) {
    if (completionLocks.current.has(taskId)) return;
    completionLocks.current.add(taskId);
    setCompleting(new Set(completionLocks.current));
    setCompletionErrors((current) => {
      const next = new Set(current);
      next.delete(taskId);
      return next;
    });
    try {
      const completedTask = await repository.complete(taskId);
      setTasks((current) => current.map((task) => task.id === taskId ? completedTask : task));
      setAnnouncement(`已完成任务：${completedTask.title}`);
    } catch {
      setCompletionErrors((current) => new Set(current).add(taskId));
    } finally {
      completionLocks.current.delete(taskId);
      setCompleting(new Set(completionLocks.current));
    }
  }

  const filteredTasks = tasks.filter((task) => filter === "all" || task.status === filter);

  return (
    <div className="tasks-page">
      <div className="tasks-toolbar">
        <Tabs<TaskFilter>
          label="任务筛选"
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "全部", count: tasks.length },
            { id: "pending", label: "进行中", count: tasks.filter((task) => task.status === "pending").length },
            { id: "completed", label: "已完成", count: tasks.filter((task) => task.status === "completed").length },
          ]}
        />
        <Button
          ref={createButtonRef}
          type="button"
          variant="primary"
          disabled={loading || loadError}
          aria-expanded={formOpen}
          aria-controls={`${formId}-form`}
          onClick={() => {
            setFormOpen(true);
            titleInputRef.current?.focus();
          }}
        >
          创建任务
        </Button>
      </div>

      <p className="tasks-announcement" role="status" aria-live="polite">{announcement}</p>

      {formOpen && (
        <Panel className="task-form-panel" aria-labelledby={`${formId}-heading`}>
          <h2 id={`${formId}-heading`}>新建任务</h2>
          <form id={`${formId}-form`} onSubmit={(event) => void createTask(event)} noValidate>
            {createError && (
              <ErrorState title="任务未能保存" description="输入内容已保留，请重新保存。" />
            )}
            <fieldset disabled={saving}>
              <FormField
                label="标题"
                htmlFor={`${formId}-title`}
                required
                error={titleError}
              >
                <Input
                  ref={titleInputRef}
                  id={`${formId}-title`}
                  name="title"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    if (titleError) setTitleError(undefined);
                  }}
                  required
                  autoFocus
                  invalid={Boolean(titleError)}
                  aria-describedby={titleError ? `${formId}-title-error` : undefined}
                />
              </FormField>
              <FormField label="描述" htmlFor={`${formId}-description`}>
                <Textarea
                  id={`${formId}-description`}
                  name="description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                />
              </FormField>
              <div className="task-form-options">
                <FormField label="分类" htmlFor={`${formId}-category`}>
                  <Select
                    id={`${formId}-category`}
                    name="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value as TaskCategory)}
                  >
                    {Object.entries(categoryLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="优先级" htmlFor={`${formId}-priority`}>
                  <Select
                    id={`${formId}-priority`}
                    name="priority"
                    value={priority}
                    onChange={(event) => setPriority(event.target.value as TaskPriority)}
                  >
                    {Object.entries(priorityLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <div className="task-form-actions">
                <Button type="button" onClick={closeForm}>取消</Button>
                <Button type="submit" variant="primary" loading={saving} aria-label="保存任务">
                  保存任务
                </Button>
              </div>
            </fieldset>
          </form>
        </Panel>
      )}

      {loading ? (
        <LoadingState title="正在载入任务" />
      ) : loadError ? (
        <ErrorState
          title="任务未能载入"
          description="请重试以读取已保存的任务。"
          action={<Button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>重试</Button>}
        />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          title={emptyTitles[filter]}
          description={filter === "all" ? "创建一项任务，记录需要做的事。" : "切换筛选可查看其他任务。"}
        />
      ) : (
        <ul className="task-list" aria-label="任务列表">
          {filteredTasks.map((task) => (
            <li key={task.id}>
              <Panel className="task-card" aria-labelledby={`task-${task.id}-title`}>
                <div className="task-card-header">
                  <h2 id={`task-${task.id}-title`}>{task.title}</h2>
                  {task.status === "pending" && (
                    <Button
                      type="button"
                      loading={completing.has(task.id)}
                      aria-label={`完成任务：${task.title}`}
                      onClick={() => void completeTask(task.id)}
                    >
                      完成任务
                    </Button>
                  )}
                </div>
                <div className="task-badges" aria-label="任务信息">
                  <Badge>{categoryLabels[task.category]}</Badge>
                  <Badge tone={task.priority === "high" ? "warning" : "neutral"}>
                    {priorityLabels[task.priority]}优先级
                  </Badge>
                  <Badge tone={task.status === "completed" ? "success" : "neutral"}>
                    {statusLabels[task.status]}
                  </Badge>
                </div>
                {task.description && <p className="task-description">{task.description}</p>}
                <dl className="task-timestamps">
                  <div>
                    <dt>创建时间</dt>
                    <dd><time dateTime={task.createdAt}>{formatTimestamp(task.createdAt)}</time></dd>
                  </div>
                  <div>
                    <dt>更新时间</dt>
                    <dd><time dateTime={task.updatedAt}>{formatTimestamp(task.updatedAt)}</time></dd>
                  </div>
                  {task.completedAt && (
                    <div>
                      <dt>完成时间</dt>
                      <dd><time dateTime={task.completedAt}>{formatTimestamp(task.completedAt)}</time></dd>
                    </div>
                  )}
                </dl>
                {completionErrors.has(task.id) && (
                  <ErrorState title="任务未能完成" description="状态未更新，请再次点击完成任务。" />
                )}
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
