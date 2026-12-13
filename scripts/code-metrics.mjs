// Static code analysis metrics for the whole project.
//
//   node scripts/code-metrics.mjs [output.md]
//
// For the backend and the frontend it reports:
//   - size: number of source files and lines of code (blank lines not counted)
//   - ESLint problems (errors and warnings)
//   - cyclomatic complexity of every function (ESLint's "complexity" rule)
//   - test coverage, read from coverage/coverage-summary.json if the
//     coverage tests have been run (npm run test:coverage)
// The result is Markdown. In GitHub Actions it is also shown on the run's
// summary page.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PACKAGES = ['backend', 'frontend'];
const COMPLEXITY_LIMIT = 10; // functions above this are hard to test and change

function sourceFiles(dir) {
  return fs.readdirSync(dir, { recursive: true })
    .filter((f) => /\.(js|jsx)$/.test(f))
    .map((f) => path.join(dir, f));
}

function countLines(files) {
  return files.reduce((sum, f) => sum + fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).length, 0);
}

function sizeOf(pkg) {
  const all = sourceFiles(path.join(ROOT, pkg, pkg === 'backend' ? '.' : 'src'))
    .filter((f) => !f.includes('node_modules') && !f.includes(`${path.sep}coverage${path.sep}`) && !f.includes(`${path.sep}dist${path.sep}`))
    .filter((f) => !/(eslint|vite|vitest)\.config\.js$/.test(f));
  const tests = all.filter((f) => /\.test\.js$/.test(f) || f.includes(`${path.sep}tests${path.sep}`));
  const code = all.filter((f) => !tests.includes(f));
  return { files: code.length, lines: countLines(code), testFiles: tests.length, testLines: countLines(tests) };
}

// Runs the package's own ESLint with the complexity rule set to 0, so it
// reports the complexity of every function, not only the ones over the limit
function lint(pkg) {
  const cwd = path.join(ROOT, pkg);
  const eslint = path.join(cwd, 'node_modules', 'eslint', 'bin', 'eslint.js');
  const run = spawnSync(process.execPath, [eslint, '--format', 'json', '--rule', 'complexity: [warn, 0]', '.'], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
  });
  if (!run.stdout) throw new Error(`ESLint failed in ${pkg}: ${run.stderr}`);
  const results = JSON.parse(run.stdout);

  let errors = 0;
  let warnings = 0;
  const functions = [];
  for (const file of results) {
    for (const m of file.messages) {
      if (m.ruleId === 'complexity') {
        const [, name, value] = /^(.*) has a complexity of (\d+)/.exec(m.message) || [];
        functions.push({ file: path.relative(cwd, file.filePath).replaceAll('\\', '/'), line: m.line, name, value: Number(value) });
      } else if (m.severity === 2) errors++;
      else warnings++;
    }
  }
  return { errors, warnings, functions };
}

function coverageOf(pkg) {
  const file = path.join(ROOT, pkg, 'coverage', 'coverage-summary.json');
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8')).total;
}

const pct = (n) => (n === undefined ? '–' : `${n.toFixed(1)}%`);

let md = `# Code metrics\n\nGenerated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC by \`scripts/code-metrics.mjs\`.\n\n`;
md += '| Metric | Backend | Frontend |\n|---|---|---|\n';

const data = Object.fromEntries(PACKAGES.map((pkg) => [pkg, { size: sizeOf(pkg), lint: lint(pkg), coverage: coverageOf(pkg) }]));
const row = (label, fn) => (md += `| ${label} | ${PACKAGES.map((p) => fn(data[p])).join(' | ')} |\n`);

row('Source files', (d) => d.size.files);
row('Lines of code (non-blank)', (d) => d.size.lines);
row('Test files', (d) => d.size.testFiles);
row('Lines of test code', (d) => d.size.testLines);
row('ESLint errors', (d) => d.lint.errors);
row('ESLint warnings', (d) => d.lint.warnings);
row('Functions analysed', (d) => d.lint.functions.length);
row('Average cyclomatic complexity', (d) => (d.lint.functions.reduce((s, f) => s + f.value, 0) / (d.lint.functions.length || 1)).toFixed(2));
row('Highest cyclomatic complexity', (d) => Math.max(0, ...d.lint.functions.map((f) => f.value)));
row(`Functions over ${COMPLEXITY_LIMIT}`, (d) => d.lint.functions.filter((f) => f.value > COMPLEXITY_LIMIT).length);
row('Statement coverage', (d) => pct(d.coverage?.statements.pct));
row('Branch coverage', (d) => pct(d.coverage?.branches.pct));
row('Function coverage', (d) => pct(d.coverage?.functions.pct));
row('Line coverage', (d) => pct(d.coverage?.lines.pct));

md += `\nFrontend coverage is measured on the logic that has unit tests (\`src/utils\`, \`src/models\`). The React pages are tested by the Playwright system tests in \`e2e/\`, which do not produce coverage.\n`;

md += '\n## Most complex functions\n\n| Package | Function | File | Complexity |\n|---|---|---|---|\n';
const top = PACKAGES.flatMap((p) => data[p].lint.functions.map((f) => ({ ...f, pkg: p })))
  .sort((a, b) => b.value - a.value)
  .slice(0, 10);
for (const f of top) md += `| ${f.pkg} | ${f.name} | ${f.file}:${f.line} | ${f.value} |\n`;

const out = process.argv[2];
if (out) fs.writeFileSync(path.resolve(out), md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(md);
