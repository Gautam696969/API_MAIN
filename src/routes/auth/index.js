const express = require("express");

const authRoutes = express.Router();

const { API_URLS, RESPONSE_STATUS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const { signUp, login } = require("./login");
const { forgetPassword, comparePassword } = require("./forget-password");
const {
  resetPassword,
  verifyExpireTokenForResetPassword,
} = require("./reset-password");
const { loginValidate } = require("../../middlewares/users.middleware");

authRoutes.post(API_URLS.WEB.SIGN_UP, async (req, res) => {
  const { timezone = "America/New_York" } = req.headers;
  return apiResponse(
    await signUp(req.body, timezone, req.headers.plateform, res),
    res,
  );
});
authRoutes.post(API_URLS.WEB.LOGIN, loginValidate(), async (req, res) => {
  const { timezone = "America/New_York" } = req.headers;
  return apiResponse(
    await login(req.body, timezone, req.headers.plateform, res),
    res,
  );
});

authRoutes.get(API_URLS.VERIFY, isAuthenticated(), (req, res) =>
  apiResponse(
    {
      status: RESPONSE_STATUS.SUCCESS,
      data: res.locals.tokenData,
    },
    res,
  ),
);

authRoutes.post(API_URLS.FORGET_PASSWORD, async (req, res) =>
  apiResponse(await forgetPassword(req.body, res), res),
);

authRoutes.post(API_URLS.RESET_PASSWORD, async (req, res) =>
  apiResponse(await resetPassword(req.body, res), res),
);

authRoutes.post(
  API_URLS.COMPARE_PASSWORD,
  isAuthenticated(),
  async (req, res) => apiResponse(await comparePassword(req.body, res), res),
);

authRoutes.get(API_URLS.VERIFY_PASSWORD_TOKEN, async (req, res) => {
  apiResponse(
    await verifyExpireTokenForResetPassword(req.headers.authorization),
    res,
  );
});

module.exports = authRoutes;
