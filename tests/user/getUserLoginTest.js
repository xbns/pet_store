import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import * as CONFIG from "../../config.js";
import * as configUtils from "../../helpers/requestCountHelper.js";

const failureRate = new Rate('user_login_failure_rate');
const requestCount = new Counter('user_login_req_count');
const latency = new Trend('user_login_latency');
const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_GET_USER_LOGIN, CONFIG.TU_GET_USER_LOGIN);

export let options = {
  scenarios: {
    getUserLogin: {
      executor: "ramping-arrival-rate",
      exec: 'getUserLogin',
      startRate: 0,
      timeunit: `${CONFIG.TU_GET_USER_LOGIN}s`,
      preAllocatedVUs: 10,
      maxVUs: 100,
      stages: [
        { target: CONFIG.TPT_GET_USER_LOGIN, duration: `${CONFIG.RAMP_UP}s` },
        { target: CONFIG.TPT_GET_USER_LOGIN, duration: `${CONFIG.HOLD_DURATION}s` },
        { target: 0, duration: `${CONFIG.TEAR_DOWN}s` },
      ],
    },
  },
  thresholds: {
    'user_login_latency': [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    'user_login_req_count': [`count >= ${expectedRequestCount}`],
    'user_login_failure_rate': [`rate < ${CONFIG.SLA_ERROR_RATE}`],
  },
  discardResponseBodies: false,
};

export const getUserLogin = (data) => {
  // Replaced CSV lookup with programmatic test execution accounts
  let randId = Math.floor(Math.random() * 1000) + 1;
  let username = `perf_test_user_${randId}`;
  let password = `Secur3_P@ss_${randId}!`;

  let params = {
    headers: { 'Accept': 'application/json' },
    tags: { name: 'GET /user/login' },
  };

  let res = http.get(`${CONFIG.PET_HOST}/api/v3/user/login?username=${username}&password=${password}`, params);
  check(res, { 'GET /user/login -> status was 200': (r) => r.status === 200 });

  latency.add(res.timings.duration);
  failureRate.add(res.status !== 200);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCount.add(1);
  }
};
