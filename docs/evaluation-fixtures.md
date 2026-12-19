# Maintainability evaluation fixtures

**Detection status for all six fixtures: pending independent SonarQube analysis.** Rule IDs are candidates, not confirmed findings. Analyzer versions and active quality profiles may differ. Each fixture is in application code; test names refer to `test/api.test.js`.

| ID | Source and function | Deliberate issue | Behavior to preserve | Regression tests | Candidate rule |
| --- | --- | --- | --- | --- | --- |
| 1 | `src/validation.js` · `isValidTitle` | An if/return pair converts a boolean condition to literal true or false. | Accept strings of trimmed length 1–120; reject blank, oversized and non-string titles. | `create trims title, applies defaults and isolates applications`; `rejects invalid fields on create and patch without partial writes` | S1126 |
| 2 | `src/validation.js` · `validateTask` | Nested conditions separately check description presence and validity. | Allow omission and empty strings; reject non-strings and more than 2,000 characters. | `rejects invalid fields on create and patch without partial writes`; `patch preserves omitted fields and updates all supported fields` | S1066 |
| 3 | `src/validation.js` · `validateFilters` | Invalid status and priority branches return identical error messages. | Either invalid filter returns the same 400 error; valid filters intersect. | `filters combine by intersection and reject invalid queries` | S1871 |
| 4 | `src/tasks.js` · `buildTask` | The initial status assignment is overwritten before use. | Prefer supplied status, then existing status, then `todo` for new tasks. | `create trims title, applies defaults and isolates applications`; `patch preserves omitted fields and updates all supported fields` | S1854 |
| 5 | `src/app.js` · `getTask` | An unnecessary `else` follows the missing-task return. | Return the requested task or a JSON 404. | `create trims title, applies defaults and isolates applications`; `delete removes a task and missing IDs return 404` | No specific rule assumed |
| 6 | `src/app.js` · `deleteTask` | The boolean result of `Map.delete` is compared explicitly with `false`. | Successful deletion returns an empty 204; repeating it returns 404. | `delete removes a task and missing IDs return 404` | S1125 |

Run `npm test` and `npm run coverage` before and after a repair. Compare HTTP behavior and use independent analysis to establish which findings were detected and resolved. Coverage alone does not establish detection.
