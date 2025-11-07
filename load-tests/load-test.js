import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const failRate = new Rate('failed_requests');

export const options = {
  stages: [
    { duration: '30s', target: 20 }, // Ramp up to 20 users
    { duration: '1m', target: 20 },  // Stay at 20 users
    { duration: '30s', target: 0 },  // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    failed_requests: ['rate<0.1'],    // Less than 10% of requests should fail
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  // Test homepage load
  const homeRes = http.get(BASE_URL);
  check(homeRes, {
    'homepage status is 200': (r) => r.status === 200,
    'homepage loads in under 1s': (r) => r.timings.duration < 1000,
  });
  failRate.add(homeRes.status !== 200);

  sleep(1);

  // Test analysis API
  const analysisRes = http.get(`${BASE_URL}/api/analysis/123`, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(analysisRes, {
    'analysis API status is 200': (r) => r.status === 200,
    'analysis API responds in under 2s': (r) => r.timings.duration < 2000,
  });
  failRate.add(analysisRes.status !== 200);

  sleep(1);

  // Test analysis creation
  const payload = JSON.stringify({
    hsCode: '850650',
    country: 'US',
    dateRange: {
      start: '2024-01',
      end: '2024-12',
    },
  });

  const createRes = http.post(`${BASE_URL}/api/analysis`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(createRes, {
    'create analysis status is 201': (r) => r.status === 201,
    'create analysis responds in under 3s': (r) => r.timings.duration < 3000,
  });
  failRate.add(createRes.status !== 201);

  sleep(2);
}