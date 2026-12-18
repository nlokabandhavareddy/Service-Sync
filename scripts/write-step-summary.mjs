import fs from 'node:fs';

const summaryPath = process.argv[2];
if (!summaryPath || !fs.existsSync(summaryPath)) {
  console.error('Usage: node scripts/write-step-summary.mjs <path-to-summary.json>');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
const total = Number(data.total || 0);
const passed = Number(data.passed || 0);
const failed = Number(data.failed || 0);
const passRate = total > 0 ? `${((passed / total) * 100).toFixed(2)}%` : '0.00%';
const duration = data.duration || '0.00s';
const title = data.title || 'Test Execution Summary';
const icon = data.icon || '📋';
const extraRows = Array.isArray(data.extraMetrics) ? data.extraMetrics : [];
const categories = Array.isArray(data.categories) ? data.categories : [];

const lines = [
  `## ${icon} ${title}`,
  '',
  '| Metric | Value | Status |',
  '| :--- | :---: | :---: |',
  `| Total Tests | ${total} | 📋 |`,
  `| Passed | ${passed} | ✅ |`,
  `| Failed | ${failed} | ${failed === 0 ? '➖' : '❌'} |`,
  `| Pass Rate | ${passRate} | 🏆 |`,
  `| Duration | ${duration} | ⏱️ |`,
  ...extraRows.map((r) => `| ${r.metric} | ${r.value} | ${r.status || '📊'} |`),
  '',
  '### 📊 Results by Category',
  '',
  '| Category | Total | Passed | Failed |',
  '| :--- | :---: | :---: | :---: |',
  ...categories.map((c) => `| ${c.category} | ${c.total} | ${c.passed} | ${c.failed} |`),
  '',
];

const markdown = lines.join('\n');
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`, 'utf8');
  console.log(`Appended summary to GITHUB_STEP_SUMMARY from ${summaryPath}`);
} else {
  console.log(markdown);
}
