import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, '..');
const outDir = path.join(webRoot, '.test-dist');

try {
  fs.rmSync(outDir, { recursive: true, force: true });

  const tscBin = path.join(webRoot, 'node_modules', 'typescript', 'bin', 'tsc');
  execFileSync(process.execPath, [tscBin, '-p', path.join(webRoot, 'tsconfig.test.json')], {
    cwd: webRoot,
    stdio: 'inherit',
  });

  const loaderCode = `
    const Module = require('module');
    const path = require('path');
    const orig = Module._resolveFilename;
    const srcRoot = ${JSON.stringify(path.join(outDir, 'src'))};
    Module._resolveFilename = function (request, parent, isMain, options) {
      if (request.startsWith('@/')) {
        return orig.call(this, path.join(srcRoot, request.slice(2)), parent, isMain, options);
      }
      return orig.call(this, request, parent, isMain, options);
    };
  `;

  const preloadPath = path.join(outDir, 'alias-loader.cjs');
  fs.writeFileSync(preloadPath, loaderCode, 'utf8');

  const compiledTest = path.join(outDir, 'tests', 'servicesync.test.js');
  const testDbPath = path.join(outDir, 'test-servicesync.db');
  const result = spawnSync(
    process.execPath,
    ['--require', preloadPath, '--test', compiledTest],
    {
      cwd: webRoot,
      stdio: 'inherit',
      env: { ...process.env, SERVICESYNC_DB_PATH: testDbPath },
    }
  );

  process.exitCode = result.status ?? 1;
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
