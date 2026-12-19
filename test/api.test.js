import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

async function client(t, server = createApp().listen(0, '127.0.0.1')) {
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));
  if (!server.listening) await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return async (path, method = 'GET', data, expected = 200, type = 'application/json') => {
    const response = await fetch(base + path, {
      method,
      headers: { 'content-type': type },
      body: typeof data === 'string' ? data : JSON.stringify(data),
    });
    assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(data)?.slice(0, 100)}`);
    if (expected === 204) return response.text();
    const body = await response.json();
    if (expected >= 400) assert.match(body.error, /\S/);
    if (expected === 201) assert.equal(response.headers.get('location'), `/tasks/${body.id}`);
    return body;
  };
}

test('startup serves an empty collection on the configured port', async t => {
  const original = process.env.PORT;
  process.env.PORT = '0';
  try {
    const { server } = await import('../src/server.js');
    const request = await client(t, server);
    assert.deepEqual(await request('/tasks'), []);
  } finally {
    if (original === undefined) delete process.env.PORT;
    else process.env.PORT = original;
  }
});

test('create trims title, applies defaults and isolates applications', async t => {
  const request = await client(t);
  const other = await client(t);
  const task = await request('/tasks', 'POST', { title: '  Write tests ' }, 201);
  assert.deepEqual(task, { id: '1', title: 'Write tests', description: '', status: 'todo', priority: 'medium' });
  assert.deepEqual(await request('/tasks/1'), task);
  assert.deepEqual(await other('/tasks'), []);
  assert.equal((await other('/tasks', 'POST', { title: 'Other' }, 201)).id, '1');
});

test('rejects invalid fields on create and patch without partial writes', async t => {
  const request = await client(t);
  const valid = { title: 'a'.repeat(120), description: 'b'.repeat(2000) };
  const task = await request('/tasks', 'POST', valid, 201);
  assert.equal(task.description, valid.description);
  await request('/tasks', 'POST', { status: 'done' }, 400);
  for (const fields of [
    { title: '  ' }, { title: null }, { title: 1 }, { title: 'a'.repeat(121) },
    { description: [] }, { description: 'x'.repeat(2001) }, { status: 'unknown' },
    { priority: null }, { id: '9' }, { extra: true }, { constructor: {} }, { ['__proto__']: {} },
  ]) {
    for (const [path, method] of [['/tasks', 'POST'], ['/tasks/1', 'PATCH']]) {
      await request(path, method, { title: 'Changed', ...fields }, 400);
    }
  }
  await request('/tasks/1', 'PATCH', {}, 400);
  assert.deepEqual(await request('/tasks'), [task]);
});

test('malformed and unsupported requests return JSON errors', async t => {
  const request = await client(t);
  for (const body of [undefined, [], {}, 'null', '{']) {
    await request('/tasks', 'POST', body, 400);
  }
  await request('/tasks', 'POST', 'not JSON', 400, 'text/plain');
  await request('/tasks', 'POST', { title: 'x'.repeat(65536) }, 413);
  await request('/tasks', 'POST', '{}', 415, 'application/json; charset=ascii');
  await request('/missing', 'GET', undefined, 404);
});

test('patch preserves omitted fields and updates all supported fields', async t => {
  const request = await client(t);
  const original = await request('/tasks', 'POST', {
    title: 'Draft', status: 'in_progress', priority: 'high', description: 'Notes',
  }, 201);
  assert.equal(original.status, 'in_progress');
  const renamed = await request('/tasks/1', 'PATCH', { title: '  Review  ' });
  assert.deepEqual(renamed, { ...original, title: 'Review' });
  const changes = { description: '', status: 'done', priority: 'low' };
  await request('/tasks/1', 'PATCH', changes);
  assert.deepEqual(await request('/tasks/1'), { ...renamed, ...changes });
});

test('patch persists the final task in place and both statuses remain readable', async t => {
  const request = await client(t);
  const first = await request('/tasks', 'POST', { title: `  ${'a'.repeat(120)}  ` }, 201);
  const second = await request('/tasks', 'POST', { title: 'Second' }, 201);
  assert.equal(first.title, 'a'.repeat(120));
  assert.deepEqual(await request('/tasks/1'), first);
  const done = { ...first, status: 'done' };
  assert.deepEqual(await request('/tasks/1', 'PATCH', { status: 'done' }), done);
  assert.deepEqual(await request('/tasks/1'), done);
  assert.deepEqual(await request('/tasks'), [done, second]);
});

test('filters combine by intersection and reject invalid queries', async t => {
  const request = await client(t);
  const a = await request('/tasks', 'POST', { title: 'A', priority: 'high' }, 201);
  const b = await request('/tasks', 'POST', { title: 'B', priority: 'high', status: 'done' }, 201);
  const c = await request('/tasks', 'POST', { title: 'C', status: 'done' }, 201);
  assert.deepEqual(await request('/tasks?priority=high'), [a, b]);
  assert.deepEqual(await request('/tasks?status=done'), [b, c]);
  assert.deepEqual(await request('/tasks?priority=high&status=done'), [b]);
  assert.deepEqual(await request('/tasks?status=in_progress'), []);
  for (const query of ['priority=urgent', 'status=', 'status=todo&status=done']) {
    const result = await request(`/tasks?${query}`, 'GET', undefined, 400);
    assert.equal(result.error, 'Invalid status or priority filter');
  }
  await request('/tasks?owner=me', 'GET', undefined, 400);
});

test('delete removes a task and missing IDs return 404', async t => {
  const request = await client(t);
  await request('/tasks', 'POST', { title: 'Remove' }, 201);
  assert.equal(await request('/tasks/1', 'DELETE', undefined, 204), '');
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const error = await request('/tasks/1', method, method === 'PATCH' ? { title: 'Gone' } : undefined, 404);
    assert.deepEqual(error, { error: 'Task not found' });
  }
  assert.deepEqual(await request('/tasks'), []);
});

test('stats count current tasks including empty groups', async t => {
  const request = await client(t);
  await request('/tasks', 'POST', { title: 'A' }, 201);
  await request('/tasks', 'POST', { title: 'B', priority: 'low' }, 201);
  await request('/tasks', 'POST', { title: 'C' }, 201);
  await request('/tasks/1', 'PATCH', { status: 'done', priority: 'low' });
  await request('/tasks/3', 'DELETE', undefined, 204);
  assert.deepEqual(await request('/stats'), {
    total: 2,
    byStatus: { todo: 1, in_progress: 0, done: 1 },
    byPriority: { low: 2, medium: 0, high: 0 },
  });
});
