import * as getUserLoginTest from "../user/getUserLoginTest.js";
import * as getUserLogoutTest from "../user/getUserLogoutTest.js";
import * as postCreateUpdateAndDeleteUserTest from "../user/postCreateUpdateAndDeleteUserTest.js";

export let options = {
  scenarios: Object.assign(
    {},
    getUserLoginTest.options.scenarios,
    getUserLogoutTest.options.scenarios,
    postCreateUpdateAndDeleteUserTest.options.scenarios
  ),
  thresholds: Object.assign(
    {},
    getUserLoginTest.options.thresholds,
    getUserLogoutTest.options.thresholds,
    postCreateUpdateAndDeleteUserTest.options.thresholds
  ),
  discardResponseBodies: true,
  userAgent: "k6",
};

export const setup = () => ({ testStartTime: Date.now() });

export const getUserLogin = (data) => {
  getUserLoginTest.getUserLogin(data);
};

export const getUserLogout = (data) => {
  getUserLogoutTest.getUserLogout(data);
};

export const createUpdateAndDeleteUsers = (data) => {
  postCreateUpdateAndDeleteUserTest.createUpdateAndDeleteUsers(data);
};
