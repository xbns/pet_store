import http from "k6/http"; 
import { check } from "k6"; 
import { Counter, Rate, Trend } from "k6/metrics"; 
import * as CONFIG from "../../config.js"; 
import * as configUtils from "../../helpers/requestCountHelper.js"; 

let status = ["pending", "available", "sold"]; 
const failureRate = new Rate("pet_find_by_status_failure_rate"); 
const requestCount = new Counter("pet_find_by_status_req_count"); 
const latency = new Trend("pet_find_by_status_latency"); 
const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_GET_FINDBYSTATUS, CONFIG.TU_GET_FINDBYSTATUS); 

export let options = { 
  scenarios: { 
    getFindByStatus: { 
      executor: "ramping-arrival-rate", 
      exec: "getFindByStatus", 
      startRate: 0, 
      timeunit: `${CONFIG.TU_GET_FINDBYSTATUS}s`, 
      preAllocatedVUs: 10, 
      maxVUs: 100, 
      stages: [ 
        { target: CONFIG.TPT_GET_FINDBYSTATUS, duration: `${CONFIG.RAMP_UP}s` }, 
        { target: CONFIG.TPT_GET_FINDBYSTATUS, duration: `${CONFIG.HOLD_DURATION}s` }, 
        { target: 0, duration: `${CONFIG.TEAR_DOWN}s` }, 
      ], 
    }, 
  }, 
  thresholds: { 
    "pet_find_by_status_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`], 
    "pet_find_by_status_req_count": [`count >= ${expectedRequestCount}`], 
    "pet_find_by_status_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`], 
  }, 
  discardResponseBodies: true, 
}; 

export const getFindByStatus = (data) => { 
  let x = Math.floor(Math.random() * status.length); 
  let params = { 
    headers: { Accept: "application/xml" }, 
    tags: { name: "GET /pet/findByStatus" }, 
  }; 
  let res = http.get(`${CONFIG.PET_HOST}/api/v3/pet/findByStatus?status=${status[x]}`, params); 
  check(res, { "GET /pet/findByStatus -> status was 200": (r) => r.status === 200 }); 
  
  latency.add(res.timings.duration); 
  failureRate.add(res.status !== 200); 
  
  if (configUtils.isWithinHoldDuration(data.testStartTime)) { 
    requestCount.add(1); 
  } 
};
