import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Tasks } from "@/routes/tasks";

afterEach(cleanup);

function createTask(title: string) {
  fireEvent.change(screen.getByLabelText("Название"), { target: { value: title } });
  fireEvent.click(screen.getByRole("button", { name: "Добавить" }));
}

describe("Local task management", () => {
  it("creates a new task with the entered priority, due date and assignee", () => {
    render(<Tasks />);
    fireEvent.change(screen.getByLabelText("Приоритет", { selector: "select" }), { target: { value: "Высокий" } });
    fireEvent.change(screen.getByLabelText("Срок"), { target: { value: "2026-12-15" } });
    fireEvent.change(screen.getByLabelText("Исполнитель"), { target: { value: "Сотрудник 4" } });
    createTask("Проверить кукурузу");
    const card = within(screen.getByRole("region", { name: "Новое" })).getByRole("article", { name: "Проверить кукурузу" });
    expect(within(card).getByText("Высокий")).toBeInTheDocument();
    expect(within(card).getByText("до 15.12.2026")).toBeInTheDocument();
    expect(within(card).getByText("Сотрудник 4")).toBeInTheDocument();
  });

  it("moves a task to the selected status", () => {
    render(<Tasks />);
    createTask("Мобильное поручение");
    fireEvent.change(screen.getByLabelText("Статус: Мобильное поручение"), { target: { value: "Выполнено" } });
    expect(within(screen.getByRole("region", { name: "Выполнено" })).getByRole("article", { name: "Мобильное поручение" })).toBeInTheDocument();
  });

  it("reveals a newly created task even when another priority was filtered", () => {
    render(<Tasks />);
    fireEvent.click(screen.getByRole("button", { name: "Высокий" }));
    createTask("Задача среднего приоритета");
    expect(screen.getByRole("article", { name: "Задача среднего приоритета" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Высокий" }));
    expect(screen.queryByRole("article", { name: "Задача среднего приоритета" })).not.toBeInTheDocument();
  });

  it("discards new tasks and status changes when the screen remounts", () => {
    const view = render(<Tasks />);
    createTask("Временная задача");
    fireEvent.change(screen.getByLabelText("Статус: План отгрузки на ноябрь"), { target: { value: "Выполнено" } });
    view.unmount();
    render(<Tasks />);
    expect(screen.queryByRole("article", { name: "Временная задача" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Новое" })).getByRole("article", { name: "План отгрузки на ноябрь" })).toBeInTheDocument();
  });

  it("rejects whitespace-only titles", () => {
    render(<Tasks />);
    createTask("   ");
    expect(screen.getAllByRole("article")).toHaveLength(7);
  });
});
