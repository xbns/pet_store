import http from "k6/http"; 
import { check, fail } from "k6"; 
import { Counter, Rate, Trend } from "k6/metrics"; 
import papaparse from "https://jslib.k6.io/papaparse/5.1.1/index.js";
import * as CONFIG from "../../config.js"; 
import * as configUtils from "../../helpers/requestCountHelper.js";

const filePet = open("../../data/petDetails.csv");
const petDetails = papaparse.parse(filePet, { header: true }).data;

const failureRateCreateOrder = new Rate("store_create_order_failure_rate"); 
const requestCountCreateOrder = new Counter("store_create_order_req_count"); 
const latencyCreateOrder = new Trend("store_create_order_latency"); 

const failureRateDeleteOrder = new Rate("store_delete_order_failure_rate"); 
const requestCountDeleteOrder = new Counter("store_delete_order_req_count"); 
const latencyDeleteOrder = new Trend("store_delete_order_latency"); 

const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_POST_STORE_ORDER, CONFIG.TU_POST_STORE_ORDER); 

export let options = { 
  scenarios: { 
    createUpdateAndDeleteOrder: { 
      executor: "ramping-arrival-rate", 
      exec: "createUpdateAndDeleteOrder", 
      startRate: 0, 
      timeunit: `${CONFIG.TU_POST_STORE_ORDER}s`, 
      preAllocatedVUs: 10, 
      maxVUs: 100, 
      stages: [ 
        { target: CONFIG.TPT_POST_STORE_ORDER, duration: `${CONFIG.RAMP_UP}s` }, 
        { target: CONFIG.TPT_POST_STORE_ORDER, duration: `${CONFIG.HOLD_DURATION}s` }, 
        { target: 0, duration: `${CONFIG.TEAR_DOWN}s` }, 
      ], 
    }, 
  }, 
  thresholds: { 
    "store_create_order_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`], 
    "store_create_order_req_count": [`count >= ${expectedRequestCount}`], 
    "store_create_order_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`], 
    "store_delete_order_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`], 
    "store_delete_order_req_count": [`count >= ${expectedRequestCount}`], 
    "store_delete_order_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`], 
  }, 
  discardResponseBodies: true, 
}; 

export const createUpdateAndDeleteOrder = (data) => { 
  let orderId = Math.floor(Math.random() * 1000000 + 1); 
  let petId = Math.floor(Math.random() * 1000000 + 1); 
  
  let paramsCreateOrder = { 
    headers: { 
      Accept: "application/json", 
      "Content-Type": "application/json", 
    }, 
    tags: { name: "POST /store/order" }, 
  }; 
  
  let payloadCreateOrder = JSON.stringify({ 
    id: orderId, 
    petId: petId, 
    quantity: 7, 
    shipDate: new Date(data.testStartTime + 5000).toISOString(), 
    status: "approved", 
    complete: true, 
  }); 
  
  let resCreateOrder = http.post(`${CONFIG.PET_HOST}/api/v3/store/order`, payloadCreateOrder, paramsCreateOrder); 
  check(resCreateOrder, { "POST /store/order -> status was 200": (r) => r.status === 200 }); 
  
  latencyCreateOrder.add(resCreateOrder.timings.duration); 
  failureRateCreateOrder.add(resCreateOrder.status !== 200); 
  
  if (configUtils.isWithinHoldDuration(data.testStartTime)) { 
    requestCountCreateOrder.add(1); 
  } 
  
  if (resCreateOrder.status !== 200) { 
    fail(`POST /store/order -> status was *not* 200 [Actual Response -> code: ${resCreateOrder.status}, body: ${resCreateOrder.body}]`); 
  } 
  
  let paramsDeleteOrder = { 
    headers: { 
      Accept: "application/json", 
      "Content-Type": "application/json", 
    }, 
    tags: { name: "DELETE /store/order" }, 
  }; 
  
  let resDeleteOrder = http.del(`${CONFIG.PET_HOST}/api/v3/store/order/${orderId}`, null, paramsDeleteOrder); 
  check(resDeleteOrder, { "DELETE /store/order -> status was 200": (r) => r.status === 200 }); 
  
  latencyDeleteOrder.add(resDeleteOrder.timings.duration); 
  failureRateDeleteOrder.add(resDeleteOrder.status !== 200); 
  
  if (configUtils.isWithinHoldDuration(data.testStartTime)) { 
    requestCountDeleteOrder.add(1); 
  } 
};
