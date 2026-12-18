const fs = require('node:fs');
const path = require('node:path');
let ExcelJS;
try {
  ExcelJS = require('exceljs');
} catch {
  ExcelJS = require(path.resolve(__dirname, '..', 'appium-tests', 'node_modules', 'exceljs'));
}

async function generateLoadReport() {
  const summaryFile = path.resolve(__dirname, 'k6-summary.json');
  if (!fs.existsSync(summaryFile)) {
    throw new Error('k6-summary.json not found. Run: k6 run --summary-export k6-summary.json baseline-test.js');
  }

  const raw = JSON.parse(fs.readFileSync(summaryFile, 'utf8'));
  const metrics = raw.metrics || {};

  const reqs = metrics.http_reqs?.values || {};
  const dur = metrics.http_req_duration?.values || {};
  const failedMetric = metrics.http_req_failed?.values || {};

  const totalRequests = Number(reqs.count || 0);
  const rps = Number(reqs.rate || 0).toFixed(2);
  const avgMs = Number(dur.avg || 0).toFixed(2);
  const minMs = Number(dur.min || 0).toFixed(2);
  const maxMs = Number(dur.max || 0).toFixed(2);
  const p95Ms = Number(dur['p(95)'] || 0).toFixed(2);
  const failedRatePct = (Number(failedMetric.rate || 0) * 100).toFixed(2);

  const checks = Array.isArray(raw.root_group?.checks)
    ? raw.root_group.checks
    : Object.values(raw.root_group?.checks || {});

  let totalCheckRuns = 0;
  let passedCheckRuns = 0;
  let failedCheckRuns = 0;

  const checkRows = checks.map((c) => {
    const passes = Number(c.passes || 0);
    const fails = Number(c.fails || 0);
    totalCheckRuns += passes + fails;
    passedCheckRuns += passes;
    failedCheckRuns += fails;
    return {
      name: c.name || 'Check',
      passes,
      fails,
      passRate: passes + fails > 0 ? `${((passes / (passes + fails)) * 100).toFixed(2)}%` : '0.00%',
    };
  });

  const workbook = new ExcelJS.Workbook();
  const sumSheet = workbook.addWorksheet('Summary');
  sumSheet.columns = [
    { header: 'Metric', key: 'metric', width: 30 },
    { header: 'Value', key: 'value', width: 22 },
  ];
  sumSheet.addRow({ metric: 'Test Scenario', value: 'Baseline Load (100 VUs / 1m)' });
  sumSheet.addRow({ metric: 'Virtual Users (VUs)', value: 100 });
  sumSheet.addRow({ metric: 'Duration', value: '1m (60s)' });
  sumSheet.addRow({ metric: 'Total Requests Sent', value: totalRequests });
  sumSheet.addRow({ metric: 'Requests Per Second (RPS)', value: `${rps} req/sec` });
  sumSheet.addRow({ metric: 'Average Response Time', value: `${avgMs} ms` });
  sumSheet.addRow({ metric: 'Min Response Time', value: `${minMs} ms` });
  sumSheet.addRow({ metric: 'Max Response Time', value: `${maxMs} ms` });
  sumSheet.addRow({ metric: 'p(95) Response Time', value: `${p95Ms} ms` });
  sumSheet.addRow({ metric: 'HTTP Failure Rate', value: `${failedRatePct}%` });
  sumSheet.addRow({ metric: 'Total Check Assertions', value: totalCheckRuns });
  sumSheet.addRow({ metric: 'Passed Assertions', value: passedCheckRuns });
  sumSheet.addRow({ metric: 'Failed Assertions', value: failedCheckRuns });

  const checksSheet = workbook.addWorksheet('Check Breakdown');
  checksSheet.columns = [
    { header: 'Check Name', key: 'name', width: 42 },
    { header: 'Passed', key: 'passes', width: 14 },
    { header: 'Failed', key: 'fails', width: 14 },
    { header: 'Pass Rate', key: 'passRate', width: 14 },
  ];
  for (const row of checkRows) checksSheet.addRow(row);

  const rawSheet = workbook.addWorksheet('Performance Metrics');
  rawSheet.columns = [
    { header: 'Metric Key', key: 'key', width: 28 },
    { header: 'Details', key: 'details', width: 65 },
  ];
  for (const [k, v] of Object.entries(metrics)) {
    rawSheet.addRow({ key: k, details: JSON.stringify(v.values || v) });
  }

  const outXlsx = path.resolve(__dirname, 'load_test_report.xlsx');
  await workbook.xlsx.writeFile(outXlsx);

  const healthChecks = checkRows.filter((r) => r.name.includes('/api/health'));
  const nearbyChecks = checkRows.filter((r) => r.name.includes('nearby'));
  const syncChecks = checkRows.filter((r) => r.name.includes('version=0'));

  const summarizeGroup = (label, list) => ({
    category: label,
    total: list.reduce((s, r) => s + r.passes + r.fails, 0),
    passed: list.reduce((s, r) => s + r.passes, 0),
    failed: list.reduce((s, r) => s + r.fails, 0),
  });

  const summaryJson = {
    title: 'Baseline Load Test Execution Summary (100 VUs / 1m)',
    icon: '⚡',
    total: totalCheckRuns,
    passed: passedCheckRuns,
    failed: failedCheckRuns,
    duration: '60.00s',
    extraMetrics: [
      { metric: 'Total Requests', value: String(totalRequests), status: '📨' },
      { metric: 'Requests / sec (RPS)', value: `${rps} req/sec`, status: '🚀' },
      { metric: 'Avg / Min / Max', value: `${avgMs}ms / ${minMs}ms / ${maxMs}ms`, status: '⏱️' },
      { metric: 'p(95) Latency', value: `${p95Ms}ms`, status: '📈' },
    ],
    categories: [
      summarizeGroup('Health Endpoint', healthChecks),
      summarizeGroup('Nearby Garages API', nearbyChecks),
      summarizeGroup('Workspace Sync API', syncChecks),
    ],
  };
  fs.writeFileSync(
    path.resolve(__dirname, 'summary.json'),
    JSON.stringify(summaryJson, null, 2),
    'utf8'
  );

  console.log(`Load Excel report saved to: ${outXlsx}`);
  console.log(`RPS: ${rps} req/sec | Avg: ${avgMs}ms | Min: ${minMs}ms | Max: ${maxMs}ms`);
}

generateLoadReport().catch((err) => {
  console.error(err);
  process.exit(1);
});
