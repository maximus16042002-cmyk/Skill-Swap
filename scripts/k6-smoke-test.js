import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1,
  iterations: 4,
  thresholds: {
    http_req_failed: ['rate<0.01'], // 0% failure rate allowed
    http_req_duration: ['p(95)<1500'], // 95% of requests must complete under 1.5s
  },
};

const BASE_URL = 'https://skill-swap-e22dc--skillswap-staging-lp0nkknw.web.app';
const ROUTES = ['/', '/login', '/register', '/discover'];

export default function () {
  for (const route of ROUTES) {
    const url = `${BASE_URL}${route}`;
    const res = http.get(url, {
      tags: { name: route },
      headers: {
        'User-Agent': 'SkillSwap-k6-SmokeTester/1.0',
        'Accept': 'text/html,application/xhtml+xml',
      },
    });

    check(res, {
      'status is 200': (r) => r.status === 200,
      'has content-type text/html': (r) => r.headers['Content-Type'] && r.headers['Content-Type'].includes('text/html'),
      'has strict CSP': (r) => Boolean(r.headers['Content-Security-Policy']),
      'has HSTS': (r) => Boolean(r.headers['Strict-Transport-Security']),
      'has X-Frame-Options': (r) => Boolean(r.headers['X-Frame-Options']),
      'TTFB under 500ms': (r) => r.timings.waiting < 500,
    });

    sleep(1);
  }
}
