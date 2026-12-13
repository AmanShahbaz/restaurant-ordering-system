# Code metrics

Generated 2026-12-13 19:26 UTC by `scripts/code-metrics.mjs`.

| Metric | Backend | Frontend |
|---|---|---|
| Source files | 37 | 46 |
| Lines of code (non-blank) | 1111 | 3043 |
| Test files | 8 | 7 |
| Lines of test code | 571 | 214 |
| ESLint errors | 0 | 0 |
| ESLint warnings | 0 | 0 |
| Functions analysed | 268 | 526 |
| Average cyclomatic complexity | 1.56 | 1.74 |
| Highest cyclomatic complexity | 9 | 11 |
| Functions over 10 | 0 | 1 |
| Statement coverage | 90.0% | 85.0% |
| Branch coverage | 82.0% | 77.7% |
| Function coverage | 92.3% | 84.2% |
| Line coverage | 93.8% | 88.3% |

Frontend coverage is measured on the logic that has unit tests (`src/utils`, `src/models`). The React pages are tested by the Playwright system tests in `e2e/`, which do not produce coverage.

## Most complex functions

| Package | Function | File | Complexity |
|---|---|---|---|
| frontend | Function 'Cart' | src/pages/Cart.jsx:11 | 11 |
| frontend | Function 'resolveRoute' | src/App.jsx:39 | 10 |
| frontend | Function 'Navbar' | src/components/Navbar.jsx:60 | 10 |
| frontend | Function 'AdminMenu' | src/pages/AdminMenu.jsx:13 | 10 |
| frontend | Function 'Menu' | src/pages/Menu.jsx:60 | 10 |
| backend | Function 'text' | src/utils/validation.js:15 | 9 |
| backend | Function 'cleanOrderItems' | src/utils/validation.js:100 | 9 |
| frontend | Function 'Feedback' | src/pages/Feedback.jsx:9 | 9 |
| frontend | Async function 'request' | src/services/httpApi.js:29 | 8 |
| frontend | Function 'salesStatsFrom' | src/services/mockStats.js:18 | 8 |
