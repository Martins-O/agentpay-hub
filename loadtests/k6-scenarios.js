import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    sentiment_burst: {
      executor: 'constant-vus',
      vus: 100,
      duration: '1m',
      exec: 'callSentiment'
    },
    payment_burst: {
      executor: 'ramping-arrival-rate',
      startRate: 50,
      timeUnit: '1m',
      preAllocatedVUs: 50,
      stages: [
        { duration: '2m', target: 200 },
        { duration: '1m', target: 0 }
      ],
      exec: 'callSentiment'
    },
    sustained_payments: {
      executor: 'constant-arrival-rate',
      rate: 1000,
      timeUnit: '5m',
      duration: '5m',
      exec: 'callSentiment'
    }
  }
};

const BACKEND = __ENV.BACKEND_URL || 'http://localhost:8080';
const TEXT = 'Cronos k6 load scenario';

export function callSentiment() {
  const res = http.get(`${BACKEND}/api/demo/sentiment?text=${encodeURIComponent(TEXT)}`);
  check(res, {
    'status is 200 or 402': (r) => r.status === 200 || r.status === 402
  });
  sleep(0.5);
}
