# Code metrics

Generated 2026-12-13 20:19 UTC by `scripts/code-metrics.mjs`.

| Metric | Backend | Frontend |
|---|---|---|
| Source files | 39 | 51 |
| Lines of code (non-blank) | 1174 | 3366 |
| Test files | 9 | 9 |
| Lines of test code | 638 | 270 |
| ESLint errors | 0 | 0 |
| ESLint warnings | 0 | 0 |
| Functions analysed | 291 | 614 |
| Average cyclomatic complexity | 1.56 | 1.73 |
| Highest cyclomatic complexity | 9 | 10 |
| Functions over 10 | 0 | 0 |
| Statement coverage | 90.5% | 87.0% |
| Branch coverage | 83.3% | 79.1% |
| Function coverage | 92.6% | 87.3% |
| Line coverage | 94.0% | 90.0% |

Frontend coverage is measured on the logic that has unit tests (`src/utils`, `src/models`). The React pages are tested by the Playwright system tests in `e2e/`, which do not produce coverage.

## Most complex functions

| Package | Function | File | Complexity |
|---|---|---|---|
| frontend | Function 'resolveRoute' | src/App.jsx:39 | 10 |
| frontend | Function 'Navbar' | src/components/Navbar.jsx:60 | 10 |
| frontend | Function 'AdminMenu' | src/pages/AdminMenu.jsx:13 | 10 |
| frontend | Function 'Menu' | src/pages/Menu.jsx:60 | 10 |
| backend | Function 'text' | src/utils/validation.js:16 | 9 |
| backend | Function 'cleanOrderItems' | src/utils/validation.js:109 | 9 |
| frontend | Function 'Cart' | src/pages/Cart.jsx:13 | 9 |
| frontend | Function 'Feedback' | src/pages/Feedback.jsx:9 | 9 |
| frontend | Function 'Bill' | src/components/BillModal.jsx:9 | 8 |
| frontend | Function 'AdminDashboard' | src/pages/AdminDashboard.jsx:21 | 8 |
