const express = require("express");

const otpRoutes = express.Router();
const { API_URLS } = require("../../constants");
const { sendOTP, verifyOTP, resendOTP } = require("./otp");
const { apiResponse } = require("../../utils/common");

otpRoutes.post(API_URLS.SEND_OTP, async (req, res) =>
  apiResponse(await sendOTP(req.body), res),
);
otpRoutes.post(API_URLS.RESEND_OTP, async (req, res) =>
  apiResponse(await resendOTP(req.body), res),
);
otpRoutes.post(API_URLS.VERIFY_OTP, async (req, res) =>
  apiResponse(await verifyOTP(req.body), res),
);

module.exports = otpRoutes;
