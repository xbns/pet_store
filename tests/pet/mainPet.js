import * as getPetFindByStatusTest from "../pet/getPetFindByStatusTest.js";
import * as postAddUpdateAndDeletePetTest from "../pet/postAddUpdateAndDeletePetTest.js";

export let options = {
  scenarios: Object.assign(
    {},
    getPetFindByStatusTest.options.scenarios,
    postAddUpdateAndDeletePetTest.options.scenarios
  ),
  thresholds: Object.assign(
    {},
    getPetFindByStatusTest.options.thresholds,
    postAddUpdateAndDeletePetTest.options.thresholds
  ),
  discardResponseBodies: true,
  userAgent: "k6",
};

export const setup = () => ({ testStartTime: Date.now() });

export const getFindByStatus = (data) => { getPetFindByStatusTest.getFindByStatus(data); };
export const addUpdateAndDeletePets = (data) => { postAddUpdateAndDeletePetTest.addUpdateAndDeletePets(data); };
