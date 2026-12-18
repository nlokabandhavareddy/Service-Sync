import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.SERVICESYNC_URL || 'http://localhost:3000').replace(/\/$/, '');

// Baseline Load Test: 100 Virtual Users running continuously for 1 minute
export const options = {
  vus: 100,
  duration: '1m',
  thresholds: {
    http_req_duration: ['avg<500', 'p(95)<1500'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    'GET /api/health returns 200': (r) => r.status === 200,
    'GET /api/health under 1500ms': (r) => r.timings.duration < 1500,
  });

  const nearbyRes = http.get(
    `${BASE_URL}/api/sync?action=nearby&lat=13.0827&lng=80.2707&radiusKm=20`
  );
  check(nearbyRes, {
    'GET /api/sync?action=nearby returns 200': (r) => r.status === 200,
    'GET /api/sync?action=nearby under 1500ms': (r) => r.timings.duration < 1500,
  });

  const versionRes = http.get(`${BASE_URL}/api/sync?version=0`);
  check(versionRes, {
    'GET /api/sync?version=0 returns 200': (r) => r.status === 200,
    'GET /api/sync?version=0 under 1500ms': (r) => r.timings.duration < 1500,
  });

  sleep(0.5);
}
