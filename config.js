export const RAMP_UP = __ENV.RAMP_UP ? parseInt(__ENV.RAMP_UP) : 30;
export const HOLD_DURATION = __ENV.HOLD_DURATION ? parseInt(__ENV.HOLD_DURATION) : 60;
export const TEAR_DOWN = __ENV.TEAR_DOWN ? parseInt(__ENV.TEAR_DOWN) : 30;
export const PET_HOST = __ENV.PET_HOST ? __ENV.PET_HOST : "https://petstore3.swagger.io";

export const SLA_90PCT_RESPONSE_TIME = 750;
export const SLA_ERROR_RATE = 0.02;
export const THROUGHPUT_TOLERANCE_PCT = 0.9;
export const TARGET_LOAD = __ENV.TARGET_LOAD ? parseFloat(__ENV.TARGET_LOAD) : 0.25;
export const GLOBAL_TIME_UNIT = 10;

export const WORKLOADS = {
  GET_FINDBYSTATUS: { tps: 5.6, tu: GLOBAL_TIME_UNIT },
  POST_PET: { tps: 1.2, tu: GLOBAL_TIME_UNIT },
  GET_USER_LOGIN: { tps: 0.5, tu: GLOBAL_TIME_UNIT },
  POST_USER: { tps: 1.2, tu: GLOBAL_TIME_UNIT },
  GET_STORE_INVENTORY: { tps: 1.2, tu: GLOBAL_TIME_UNIT },
  POST_STORE_ORDER: { tps: 1.2, tu: GLOBAL_TIME_UNIT },
};

const getConvertedLoad = (tps, timeUnit) => {
  const convertedLoad = Math.round(tps * timeUnit);
  return convertedLoad <= 0 ? 1 : convertedLoad;
};

// Throughput Exports
export const TPT_GET_FINDBYSTATUS = getConvertedLoad(WORKLOADS.GET_FINDBYSTATUS.tps, WORKLOADS.GET_FINDBYSTATUS.tu);
export const TPT_POST_PET = getConvertedLoad(WORKLOADS.POST_PET.tps, WORKLOADS.POST_PET.tu);
export const TPT_GET_USER_LOGIN = getConvertedLoad(WORKLOADS.GET_USER_LOGIN.tps, WORKLOADS.GET_USER_LOGIN.tu);
export const TPT_POST_USER = getConvertedLoad(WORKLOADS.POST_USER.tps, WORKLOADS.POST_USER.tu);
export const TPT_GET_STORE_INVENTORY = getConvertedLoad(WORKLOADS.GET_STORE_INVENTORY.tps, WORKLOADS.GET_STORE_INVENTORY.tu);
export const TPT_POST_STORE_ORDER = getConvertedLoad(WORKLOADS.POST_STORE_ORDER.tps, WORKLOADS.POST_STORE_ORDER.tu);

// Time Unit (TU) Exports for the Executors
export const TU_GET_FINDBYSTATUS = WORKLOADS.GET_FINDBYSTATUS.tu;
export const TU_POST_PET = WORKLOADS.POST_PET.tu;
export const TU_GET_USER_LOGIN = WORKLOADS.GET_USER_LOGIN.tu;
export const TU_POST_USER = WORKLOADS.POST_USER.tu;
export const TU_GET_STORE_INVENTORY = WORKLOADS.GET_STORE_INVENTORY.tu;
export const TU_POST_STORE_ORDER = WORKLOADS.POST_STORE_ORDER.tu;
