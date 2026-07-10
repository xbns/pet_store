import http from 'k6/http';
import { check, fail } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { vu } from 'k6/execution';
import * as CONFIG from "../../config.js";
import * as configUtils from "../../helpers/requestCountHelper.js";

const failureRateCreateUser = new Rate('user_create_failure_rate');
const requestCountCreateUser = new Counter('user_create_req_count');
const latencyCreateUser = new Trend('user_create_latency');
const failureRateLoginUser = new Rate('user_login_failure_rate');
const requestCountLoginUser = new Counter('user_login_req_count');
const latencyLoginUser = new Trend('user_login_latency');
const failureRateDeleteUser = new Rate('user_delete_failure_rate');
const requestCountDeleteUser = new Counter('user_delete_req_count');
const latencyDeleteUser = new Trend('user_delete_latency');
const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_POST_USER, CONFIG.TU_POST_USER);

export let options = {
  scenarios: {
    createUpdateAndDeleteUsers: {
      executor: "ramping-arrival-rate",
      exec: 'createUpdateAndDeleteUsers',
      startRate: 0,
      timeunit: `${CONFIG.TU_POST_USER}s`,
      preAllocatedVUs: 10,
      maxVUs: 100,
      stages: [
        { target: CONFIG.TPT_POST_USER, duration: `${CONFIG.RAMP_UP}s` },
        { target: CONFIG.TPT_POST_USER, duration: `${CONFIG.HOLD_DURATION}s` },
        { target: 0, duration: `${CONFIG.TEAR_DOWN}s` },
      ],
    },
  },
  thresholds: {
    'user_create_latency': [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    'user_create_req_count': [`count >= ${expectedRequestCount}`],
    'user_create_failure_rate': [`rate < ${CONFIG.SLA_ERROR_RATE}`],
    'user_login_latency': [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    'user_login_failure_rate': [`rate < ${CONFIG.SLA_ERROR_RATE}`],
    'user_delete_latency': [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    'user_delete_failure_rate': [`rate < ${CONFIG.SLA_ERROR_RATE}`],
  },
  discardResponseBodies: false,
};

export const createUpdateAndDeleteUsers = (data) => {
  let uniqueId = Math.floor(1000000 + (vu.idInTest * 10000) + vu.iterationInScenario);
  let entropy = Math.random().toString(36).substring(2, 7);
  let uniqueUsername = `perf_user_vu${vu.idInTest}_${entropy}`;
  let uniqueEmail = `perf_email_${vu.idInTest}_${entropy}@loadtest.local`;
  let strongPassword = `Secur3_P@ss_${vu.idInTest}_${entropy}!`;

  let commonHeaders = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };

  let payloadCreateUser = JSON.stringify({
    "id": uniqueId,
    "username": uniqueUsername,
    "firstName": "Performance",
    "lastName": `Tester-${vu.idInTest}`,
    "email": uniqueEmail,
    "password": strongPassword,
    "phone": "555-0199",
    "userStatus": 1
  });

  let resCreateUser = http.post(`${CONFIG.PET_HOST}/api/v3/user`, payloadCreateUser, { headers: commonHeaders, tags: { name: 'POST /user' } });
  let isCreateOk = check(resCreateUser, { 'POST /user -> status was 200 or 201': (r) => r.status === 200 || r.status === 201 });

  latencyCreateUser.add(resCreateUser.timings.duration);
  failureRateCreateUser.add(!isCreateOk);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCountCreateUser.add(1);
  }

  if (!isCreateOk) {
    console.error(`Creation Failed! Status: ${resCreateUser.status}. Server Response: ${resCreateUser.body}`);
    fail(`Aborting iteration: POST /user failed.`);
  }

  let resLoginUser = http.get(
    `${CONFIG.PET_HOST}/api/v3/user/login?username=${uniqueUsername}&password=${strongPassword}`,
    { headers: { 'Accept': 'application/json' }, tags: { name: 'GET /user/login' } }
  );
  let isLoginOk = check(resLoginUser, { 'GET /user/login -> status was 200': (r) => r.status === 200 });

  latencyLoginUser.add(resLoginUser.timings.duration);
  failureRateLoginUser.add(!isLoginOk);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCountLoginUser.add(1);
  }

  let resDeleteUser = http.del(`${CONFIG.PET_HOST}/api/v3/user/${uniqueUsername}`, null, { headers: commonHeaders, tags: { name: 'DELETE /user' } });
  let isDeleteOk = check(resDeleteUser, { 'DELETE /user -> status was 200': (r) => r.status === 200 });

  latencyDeleteUser.add(resDeleteUser.timings.duration);
  failureRateDeleteUser.add(!isDeleteOk);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCountDeleteUser.add(1);
  }
};
