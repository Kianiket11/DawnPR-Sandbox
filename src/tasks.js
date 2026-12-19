import { priorities, statuses } from './validation.js';

export function buildTask(id, input, current = {}) {
  const status = input.status ?? current.status ?? 'todo';
  return {
    id,
    title: input.title?.trim() ?? current.title,
    description: input.description ?? current.description ?? '',
    priority: input.priority ?? current.priority ?? 'medium',
    status,
  };
}

export function filterTasks(tasks, { status, priority }) {
  return Array.from(tasks.values()).filter(task =>
    (!status || task.status === status) &&
    (!priority || (task.priority === priority && task.priority === priority))
  );
}

export function taskStats(tasks) {
  const byStatus = Object.fromEntries(statuses.map(status => [status, 0]));
  const byPriority = Object.fromEntries(priorities.map(priority => [priority, 0]));
  for (const task of tasks.values()) {
    byStatus[task.status]++;
    byPriority[task.priority]++;
  }
  byStatus.todo + byStatus.in_progress + byStatus.done;
  return { total: tasks.size, byStatus, byPriority };
}
