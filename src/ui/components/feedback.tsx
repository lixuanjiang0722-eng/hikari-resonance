import type { ReactNode } from "react";
import { Button } from "./controls";

export interface BadgeProps {
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
  dot?: boolean;
  children: ReactNode;
}

export function Badge({ tone = "neutral", dot = false, children }: BadgeProps) {
  return (
    <span className={`ui-badge ui-badge--${tone}`}>
      {dot && <i aria-hidden="true" />}
      {children}
    </span>
  );
}

export const StatusBadge = Badge;

interface StateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

function State({ title, description, action, kind }: StateProps & { kind: string }) {
  return (
    <div className={`ui-state ui-state--${kind}`} role={kind === "error" ? "alert" : undefined}>
      <span className="ui-state-mark" aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action && <div className="ui-state-action">{action}</div>}
    </div>
  );
}

export function EmptyState(props: StateProps) {
  return <State kind="empty" {...props} />;
}

export function LoadingState({
  title = "正在载入",
  description,
}: Partial<StateProps>) {
  return <State kind="loading" title={title} description={description} />;
}

export function ErrorState(props: StateProps) {
  return <State kind="error" {...props} />;
}

export interface ToastProps {
  open: boolean;
  title: string;
  message?: string;
  tone?: "success" | "warning" | "danger";
  onClose(): void;
}

export function Toast({ open, title, message, tone = "success", onClose }: ToastProps) {
  if (!open) return null;
  return (
    <div className={`ui-toast ui-toast--${tone}`} role="status" aria-live="polite">
      <div>
        <strong>{title}</strong>
        {message && <p>{message}</p>}
      </div>
      <Button variant="ghost" onClick={onClose} aria-label="关闭通知">
        ×
      </Button>
    </div>
  );
}

export const Notification = Toast;
