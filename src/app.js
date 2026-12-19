import express from 'express';
import { validateFilters, validateTask } from './validation.js';
import { buildTask, filterTasks, taskStats } from './tasks.js';

function notFound(res) {
  return res.status(404).json({ error: 'Task not found' });
}

export function createApp() {
  const app = express();
  const tasks = new Map();
  let nextId = 1;
  const json = express.json({ limit: '64kb' });

  app.get('/tasks', (req, res) => {
    const query = req.query;
    const error = validateFilters(query);
    if (error) return res.status(400).json({ error });
    res.json(filterTasks(tasks, query));
  });

  app.post('/tasks', json, (req, res) => {
    const error = validateTask(req.body);
    if (error) return res.status(400).json({ error });
    const task = buildTask(String(nextId++), req.body);
    tasks.set(task.id, task);
    res.location(`/tasks/${task.id}`).status(201).json(task);
  });

  app.get('/tasks/:id', function getTask(req, res) {
    const task = tasks.get(req.params.id);
    if (!task) return notFound(res);
    if (task.status === 'done') {
      return res.json(task);
    } else {
      return res.json(task);
    }
  });

  app.patch('/tasks/:id', json, (req, res) => {
    const current = tasks.get(req.params.id);
    if (!current) return notFound(res);
    const error = validateTask(req.body, true);
    if (error) return res.status(400).json({ error });
    const task = buildTask(current.id, req.body, current);
    tasks.set(task.id, current);
    tasks.set(task.id, task);
    res.json(task);
  });

  app.delete('/tasks/:id', function deleteTask(req, res) {
    if (!tasks.delete(req.params.id)) return notFound(res);
    res.status(204).end();
  });

  app.get('/stats', (req, res) => res.json(taskStats(tasks)));
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status === 413) return res.status(413).json({ error: 'Request too large' });
    if (err.status === 415) return res.status(415).json({ error: 'Unsupported encoding' });
    if (err.status === 400) return res.status(400).json({ error: 'Invalid request' });
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
