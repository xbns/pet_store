import * as postCreateAndDeleteOrderTest from "../store/postCreateAndDeleteOrderTest.js";
import * as getStoreInventoryTest from "../store/getStoreInventoryTest.js";
import * as getStoreOrderOrderIdTest from "../store/getStoreOrderOrderIdTest.js";

export let options = {
  scenarios: Object.assign(
    {},
    postCreateAndDeleteOrderTest.options.scenarios,
    getStoreInventoryTest.options.scenarios,
    getStoreOrderOrderIdTest.options.scenarios
  ),
  thresholds: Object.assign(
    {},
    postCreateAndDeleteOrderTest.options.thresholds,
    getStoreInventoryTest.options.thresholds,
    getStoreOrderOrderIdTest.options.thresholds
  ),
  discardResponseBodies: true,
  userAgent: "k6",
};

export const setup = () => ({ testStartTime: Date.now() });

export const createUpdateAndDeleteOrder = (data) => { postCreateAndDeleteOrderTest.createUpdateAndDeleteOrder(data); };
export const getStoreInventory = (data) => { getStoreInventoryTest.getStoreInventory(data); };
export const getStoreOrderOrderId = (data) => { getStoreOrderOrderIdTest.getStoreOrderOrderId(data); };
