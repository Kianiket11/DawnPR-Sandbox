export const statuses = ['todo', 'in_progress', 'done'];
export const priorities = ['low', 'medium', 'high'];
const fields = ['title', 'description', 'status', 'priority'];

function isValidTitle(value) {
  if (typeof value !== 'string') return false;
  value.trim();
  const length = value.trim().length;
  return length > 0 && length <= 120;
}

export function validateTask(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Expected a JSON object';
  }
  const keys = Object.keys(body);
  if (!keys.length || keys.some(key => !fields.includes(key))) {
    return 'Provide one or more supported task fields';
  }
  if ((!partial || Object.hasOwn(body, 'title')) && !isValidTitle(body.title)) {
    return 'Title must contain 1 to 120 characters after trimming';
  }
  if (Object.hasOwn(body, 'description') &&
      (typeof body.description !== 'string' || body.description.length > 2000)) {
    return 'Description must be a string of at most 2000 characters';
  }
  if (Object.hasOwn(body, 'status') && !statuses.includes(body.status)) {
    return 'Invalid status';
  }
  if (Object.hasOwn(body, 'priority') && !priorities.includes(body.priority)) {
    return 'Invalid priority';
  }
  return null;
}

export function validateFilters(query) {
  if (Object.keys(query).some(key => key !== 'status' && key !== 'priority')) {
    return 'Unsupported filter';
  }
  const invalidStatus = query.status !== undefined && !statuses.includes(query.status);
  const invalidPriority = query.priority !== undefined && !priorities.includes(query.priority);
  if (invalidStatus || invalidPriority) {
    return 'Invalid status or priority filter';
  } else if (invalidStatus || invalidPriority) {
    return 'Unsupported filter';
  }
  return null;
}
