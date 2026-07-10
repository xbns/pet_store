import http from "k6/http";
import { check } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";
import papaparse from "https://jslib.k6.io/papaparse/5.1.1/index.js";
import { vu } from "k6/execution";
import * as CONFIG from "../../config.js";
import * as configUtils from "../../helpers/requestCountHelper.js";

const filePet = open("../../data/petDetails.csv");
const petDetails = papaparse.parse(filePet, { header: true }).data;

const failureRate = new Rate("store_get_order_failure_rate");
const requestCount = new Counter("store_get_order_req_count");
const latency = new Trend("store_get_order_latency");
const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_POST_STORE_ORDER, CONFIG.TU_POST_STORE_ORDER);

export let options = {
  scenarios: {
    getStoreOrderOrderId: {
      executor: "ramping-arrival-rate",
      exec: "getStoreOrderOrderId",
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
    "store_get_order_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    "store_get_order_req_count": [`count >= ${expectedRequestCount}`],
    "store_get_order_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`],
  },
};

export const getStoreOrderOrderId = (data) => {
  const rowIndex = (vu.idInTest - 1 + vu.iterationInScenario) % petDetails.length;
  const currentRecord = petDetails[rowIndex];

  // 1. Setup Phase: Create an order inline so we have a guaranteed valid ID to query
  const orderPayload = JSON.stringify({
    petId: Number(currentRecord.categoryId || 1),
    quantity: 1,
    shipDate: new Date().toISOString(),
    status: "placed",
    complete: false
  });

  const postParams = {
    headers: {
      "Content-Type": "application/json",
      "accept": "application/json"
    },
    tags: { name: "Setup-POST-Order" }
  };

  const setupRes = http.post(`${CONFIG.PET_HOST}/api/v3/store/order`, orderPayload, postParams);

  if (setupRes.status !== 200 && setupRes.status !== 201) {
    // If the prerequisite setup fails, register it and exit safely to avoid a cascade of 404s
    failureRate.add(true);
    return;
  }

  // 2. Parse the true server-generated ID safely
  const createdOrder = JSON.parse(setupRes.body);
  const targetOrderId = createdOrder.id;

  // 3. Execution Phase: Run the targeted test against the known valid ID
  let params = {
    headers: { accept: "application/json" },
    tags: { name: "GET Store/order/orderId" },
  };

  let res = http.get(`${CONFIG.PET_HOST}/api/v3/store/order/${targetOrderId}`, params);
  const isOk = check(res, { "GET Store/order/orderId -> status was 200": (r) => r.status === 200 });

  latency.add(res.timings.duration);
  failureRate.add(!isOk);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCount.add(1);
  }

  // 4. Teardown Phase: Clean up after ourselves to keep database state clean
  http.del(`${CONFIG.PET_HOST}/api/v3/store/order/${targetOrderId}`, null, { tags: { name: "Teardown-DELETE-Order" } });
};
