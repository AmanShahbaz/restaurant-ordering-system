# Code metrics

Generated 2026-12-13 13:30 UTC by `scripts/code-metrics.mjs`.

| Metric | Backend | Frontend |
|---|---|---|
| Source files | 33 | 38 |
| Lines of code (non-blank) | 945 | 2324 |
| Test files | 6 | 4 |
| Lines of test code | 428 | 155 |
| ESLint errors | 0 | 0 |
| ESLint warnings | 0 | 0 |
| Functions analysed | 227 | 386 |
| Average cyclomatic complexity | 1.59 | 1.77 |
| Highest cyclomatic complexity | 9 | 11 |
| Functions over 10 | 0 | 1 |
| Statement coverage | 90.0% | 81.7% |
| Branch coverage | 80.7% | 74.3% |
| Function coverage | 91.0% | 81.3% |
| Line coverage | 94.4% | 86.0% |

Frontend coverage is measured on the logic that has unit tests (`src/utils`, `src/models`). The React pages are tested by the Playwright system tests in `e2e/`, which do not produce coverage.

## Most complex functions

| Package | Function | File | Complexity |
|---|---|---|---|
| frontend | Function 'Cart' | src/pages/Cart.jsx:11 | 11 |
| frontend | Function 'resolveRoute' | src/App.jsx:37 | 10 |
| frontend | Function 'Navbar' | src/components/Navbar.jsx:19 | 10 |
| frontend | Function 'AdminMenu' | src/pages/AdminMenu.jsx:13 | 10 |
| backend | Function 'text' | src/utils/validation.js:15 | 9 |
| backend | Function 'cleanOrderItems' | src/utils/validation.js:100 | 9 |
| frontend | Function 'Feedback' | src/pages/Feedback.jsx:9 | 9 |
| frontend | Async function 'request' | src/services/httpApi.js:29 | 8 |
| frontend | Function 'validateFeedback' | src/utils/validation.js:56 | 8 |
| backend | Async function 'updateUser' | src/services/userService.js:15 | 7 |
