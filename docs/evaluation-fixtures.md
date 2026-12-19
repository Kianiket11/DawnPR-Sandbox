# Maintainability evaluation fixtures

## V1 historical result

SonarQube Cloud detected **zero findings** for the six V1 fixtures. V2 replaces those patterns in the same application code.

## V2 inventory

**Detection status: pending independent SonarQube Cloud analysis for all six fixtures.** The rule IDs below identify the intended checks, not confirmed findings. Regression test names refer to `test/api.test.js`.

| Rule | Source location | Intentional issue | Expected behavior | Regression tests |
| --- | --- | --- | --- | --- |
| `javascript:S3923` | `src/app.js:33-37` · `getTask` | Both branches of the complete status check return the same JSON response. | Return the stored task regardless of status; missing IDs still return 404. | `patch persists the final task in place and both statuses remain readable`; `delete removes a task and missing IDs return 404` |
| `javascript:S1764` | `src/tasks.js:17` · `filterTasks` | Both operands of `&&` compare the task priority with the requested priority. | Match priority once in effect and intersect it with the optional status filter. | `filters combine by intersection and reject invalid queries` |
| `javascript:S2201` | `src/validation.js:7` · `isValidTitle` | The first `trim()` result is discarded; the second supplies the length. | Accept only strings with 1–120 characters after trimming. | `rejects invalid fields on create and patch without partial writes`; `patch persists the final task in place and both statuses remain readable` |
| `javascript:S1862` | `src/validation.js:42-46` · `validateFilters` | The `else if` repeats the invalid-filter condition and cannot run. | Invalid status or priority returns 400 with `Invalid status or priority filter`; unknown keys still fail separately. | `filters combine by intersection and reject invalid queries` |
| `javascript:S905` | `src/tasks.js:28` · `taskStats` | A standalone sum of status counts has no side effects. | Report the collection size and counts for every status and priority, including zero counts. | `stats count current tasks including empty groups` |
| `javascript:S4143` | `src/app.js:46-47` · `PATCH /tasks/:id` | Two consecutive `Map.set` calls write the same key; the updated task replaces the first write before any read. | Persist only the final task, preserving omitted fields and list order. | `patch persists the final task in place and both statuses remain readable`; `patch preserves omitted fields and updates all supported fields` |

Run `npm test` and `npm run coverage` before and after repairs to check behavior. Compare independent analysis results against the inventory to measure detection; passing tests and coverage do not establish rule detection.
