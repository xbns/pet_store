import http from "k6/http";
import { check, fail } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";
import * as CONFIG from "../../config.js";
import * as configUtils from "../../helpers/requestCountHelper.js";

// Replaced external petDetails.csv structure with an un-serialized object dictionary array
const mockPetDetails = [
  { name: "Max", categoryId: 1, categoryName: "Dogs", status: "available" },
  { name: "Bella", categoryId: 1, categoryName: "Dogs", status: "available" },
  { name: "Charlie", categoryId: 2, categoryName: "Cats", status: "pending" },
  { name: "Luna", categoryId: 2, categoryName: "Cats", status: "available" },
  { name: "Goldie", categoryId: 3, categoryName: "Fish", status: "sold" }
];

const failureRateAddPet = new Rate("pet_add_failure_rate");
const requestCountAddPet = new Counter("pet_add_req_count");
const latencyAddPet = new Trend("pet_add_latency");
const failureRateUpdatePet = new Rate("pet_update_failure_rate");
const requestCountUpdatePet = new Counter("pet_update_req_count");
const latencyUpdatePet = new Trend("pet_update_latency");
const failureRateDeletePet = new Rate("pet_delete_failure_rate");
const requestCountDeletePet = new Counter("pet_delete_req_count");
const latencyDeletePet = new Trend("pet_delete_latency");
const expectedRequestCount = configUtils.getExpectedRequestCount(CONFIG.TPT_POST_PET, CONFIG.TU_POST_PET);

export let options = {
  scenarios: {
    addUpdateAndDeletePets: {
      executor: "ramping-arrival-rate",
      exec: "addUpdateAndDeletePets",
      startRate: 0,
      timeunit: `${CONFIG.TU_POST_PET}s`,
      preAllocatedVUs: 10,
      maxVUs: 100,
      stages: [
        { target: CONFIG.TPT_POST_PET, duration: `${CONFIG.RAMP_UP}s` },
        { target: CONFIG.TPT_POST_PET, duration: `${CONFIG.HOLD_DURATION}s` },
        { target: 0, duration: `${CONFIG.TEAR_DOWN}s` },
      ],
    },
  },
  thresholds: {
    "pet_add_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    "pet_add_req_count": [`count >= ${expectedRequestCount}`],
    "pet_add_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`],
    "pet_update_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    "pet_update_req_count": [`count >= ${expectedRequestCount}`],
    "pet_update_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`],
    "pet_delete_latency": [`p(90) < ${CONFIG.SLA_90PCT_RESPONSE_TIME}`],
    "pet_delete_req_count": [`count >= ${expectedRequestCount}`],
    "pet_delete_failure_rate": [`rate < ${CONFIG.SLA_ERROR_RATE}`],
  },
  discardResponseBodies: true,
};

export const addUpdateAndDeletePets = (data) => {
  let petId = Math.floor(Math.random() * 1000000 + 1);
  let x = Math.floor(Math.random() * mockPetDetails.length);
  let activePetSelection = mockPetDetails[x];

  let paramsAddPet = {
    headers: { Accept: "application/xml", "Content-Type": "application/json" },
    tags: { name: "POST /pet" },
  };

  let payloadAddPet = JSON.stringify({
    id: petId,
    name: activePetSelection.name,
    category: {
      id: activePetSelection.categoryId,
      name: activePetSelection.categoryName,
    },
    photoUrls: ["string"],
    tags: [{ id: 0, name: "string" }],
    status: activePetSelection.status,
  });

  let resAddPet = http.post(`${CONFIG.PET_HOST}/api/v3/pet`, payloadAddPet, paramsAddPet);
  check(resAddPet, { "POST /pet -> status was 200": (r) => r.status === 200 });

  latencyAddPet.add(resAddPet.timings.duration);
  failureRateAddPet.add(resAddPet.status !== 200);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCountAddPet.add(1);
  }

  if (resAddPet.status !== 200) {
    fail(`POST /pet -> status was *not* 200 [Actual Response -> code: ${resAddPet.status}, body: ${resAddPet.body}]`);
  }

  let newStatus = ["pending", "sold"];
  let y = Math.floor(Math.random() * newStatus.length);

  let paramsUpdatePet = {
    headers: { Accept: "application/xml", "Content-Type": "application/json" },
    tags: { name: "PUT /pet" },
  };

  let payloadUpdatePet = JSON.stringify({
    id: petId,
    name: activePetSelection.name,
    category: {
      id: activePetSelection.categoryId,
      name: activePetSelection.categoryName,
    },
    photoUrls: ["string"],
    tags: [{ id: 0, name: "string" }],
    status: newStatus[y],
  });

  let resUpdatePet = http.put(`${CONFIG.PET_HOST}/api/v3/pet`, payloadUpdatePet, paramsUpdatePet);
  check(resUpdatePet, { "PUT /pet -> status was 200": (r) => r.status === 200 });

  latencyUpdatePet.add(resUpdatePet.timings.duration);
  failureRateUpdatePet.add(resUpdatePet.status !== 200);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCountUpdatePet.add(1);
  }

  if (resUpdatePet.status !== 200) {
    fail(`PUT /pet -> status was *not* 200 [Actual Response -> code: ${resUpdatePet.status}, body: ${resUpdatePet.body}]`);
  }

  let paramsDeletePet = {
    headers: { Accept: "application/xml", "Content-Type": "application/json" },
    tags: { name: "DELETE /pet" },
  };

  let resDeletePet = http.del(`${CONFIG.PET_HOST}/api/v3/pet/${petId}`, null, paramsDeletePet);
  check(resDeletePet, { "DELETE /pet -> status was 200": (r) => r.status === 200 });

  latencyDeletePet.add(resDeletePet.timings.duration);
  failureRateDeletePet.add(resDeletePet.status !== 200);

  if (configUtils.isWithinHoldDuration(data.testStartTime)) {
    requestCountDeletePet.add(1);
  }
};
