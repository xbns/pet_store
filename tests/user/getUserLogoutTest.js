import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import * as CONFIG from "../../config.js";
import * as configUtils from "../../helpers/requestCountHelper.js";

const failureRate = new Rate('user_logout_failure_rate');
const requestCount = new Counter('user_logout_req_count');
const latency = new Trend('user_logout_latency');
const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_GET_USER_LOGIN, CONFIG.TU_GET_USER_LOGIN);

export let options = {
  scenarios: {
    getUserLogout: {
      executor: "ramping-arrival-rate",
      exec: 'getUserLogout',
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
    'user_logout_latency': [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    'user_logout_req_count': [`count >= ${expectedRequestCount}`],
    'user_logout_failure_rate': [`rate < ${CONFIG.SLA_ERROR_RATE}`],
  },
  discardResponseBodies: false,
};

export const getUserLogout = (data) => {
  let params = {
    headers: { 'Accept': 'application/json' },
    tags: { name: 'GET /user/logout' },
  };

  let res = http.get(`${CONFIG.PET_HOST}/api/v3/user/logout`, params);

  check(res, { 'GET /user/logout -> status was 200': (r) => r.status === 200 });

  latency.add(res.timings.duration);
  failureRate.add(res.status !== 200);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCount.add(1);
  }
};
