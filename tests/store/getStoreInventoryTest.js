import http from "k6/http";
import { check } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";
import * as CONFIG from "../../config.js";
import * as configUtils from "../../helpers/requestCountHelper.js";

const failureRate = new Rate("store_inventory_failure_rate");
const requestCount = new Counter("store_inventory_req_count");
const latency = new Trend("store_inventory_latency");
const expectedRequestCount = configUtils.getExpectedRequestCount(
  CONFIG.TPT_GET_STORE_INVENTORY,
  CONFIG.TU_GET_STORE_INVENTORY,
);

export let options = {
  scenarios: {
    getStoreInventory: {
      executor: "ramping-arrival-rate",
      exec: "getStoreInventory",
      startRate: 0,
      timeunit: `${CONFIG.TU_GET_STORE_INVENTORY}s`,
      preAllocatedVUs: 10,
      maxVUs: 100,
      stages: [
        {
          target: CONFIG.TPT_GET_STORE_INVENTORY,
          duration: `${CONFIG.RAMP_UP}s`,
        },
        {
          target: CONFIG.TPT_GET_STORE_INVENTORY,
          duration: `${CONFIG.HOLD_DURATION}s`,
        },
        { target: 0, duration: `${CONFIG.TEAR_DOWN}s` },
      ],
    },
  },
  thresholds: {
    store_inventory_latency: [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    store_inventory_req_count: [`count >= ${expectedRequestCount}`],
    store_inventory_failure_rate: [`rate < ${CONFIG.SLA_ERROR_RATE}`],
  },
  discardResponseBodies: true,
};

export const getStoreInventory = (data) => {
  let params = {
    headers: { Accept: "application/json" },
    tags: { name: "GET /store/inventory" },
  };

  let res = http.get(`${CONFIG.PET_HOST}/api/v3/store/inventory`, params);
  check(res, {
    "GET /store/inventory -> status was 200": (r) => r.status === 200,
  });

  latency.add(res.timings.duration);
  failureRate.add(res.status !== 200);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCount.add(1);
  }
};
