import type { HTMLAttributes, ReactNode } from "react";

export interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <div className={`ui-page-header ${className}`.trim()}>
      <div>
        <p className="ui-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="ui-page-description">{description}</p>}
      </div>
      {actions && <div className="ui-page-actions">{actions}</div>}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: Omit<PageHeaderProps, "className">) {
  return (
    <div className="ui-section-header">
      <div>
        <p className="ui-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="ui-section-actions">{actions}</div>}
    </div>
  );
}

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  as?: "section" | "article" | "div";
  tone?: "default" | "accent";
}

export function Panel({
  as: Component = "section",
  tone = "default",
  className = "",
  ...props
}: PanelProps) {
  return (
    <Component
      className={`ui-panel ui-panel--${tone} ${className}`.trim()}
      {...props}
    />
  );
}

export const Card = Panel;
