import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, EmptyState, FormField, Input, Modal } from ".";

describe("UI primitives", () => {
  it("handles button interaction and disables a loading button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>保存</Button>);

    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(onClick).toHaveBeenCalledOnce();

    rerender(<Button loading onClick={onClick}>保存</Button>);
    expect(screen.getByRole("button", { name: "处理中…" })).toBeDisabled();
  });

  it("opens and closes a modal", async () => {
    const user = userEvent.setup();

    function ModalHarness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>打开详情</Button>
          <Modal open={open} title="任务详情" onClose={() => setOpen(false)}>
            <p>可编辑内容</p>
          </Modal>
        </>
      );
    }

    render(<ModalHarness />);
    await user.click(screen.getByRole("button", { name: "打开详情" }));
    expect(screen.getByRole("dialog", { name: "任务详情" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "关闭" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders a form validation error", () => {
    render(
      <FormField label="标题" htmlFor="title" error="请输入任务标题" required>
        <Input id="title" invalid />
      </FormField>,
    );

    expect(screen.getByLabelText(/标题/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("请输入任务标题");
  });

  it("renders an empty state without placeholder data", () => {
    render(<EmptyState title="还没有任务" description="创建后会出现在这里。" />);
    expect(screen.getByText("还没有任务")).toBeInTheDocument();
    expect(screen.getByText("创建后会出现在这里。")).toBeInTheDocument();
  });
});
