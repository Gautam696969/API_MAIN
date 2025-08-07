const rateLimit = require("express-rate-limit");
const { RESPONSE_STATUS, MESSAGES } = require("../constants");
const { apiResponse, verifyToken, catchErrorMail } = require("../utils/common");

exports.limiterAuth = rateLimit({
  windowMs: 60000, // 1 minutes
  max: 100, // Limit each IP to 100 requests per `window` (here, per 1 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

exports.limiterAll = rateLimit({
  windowMs: 60000, // 1 minutes
  max: 500, // Limit each IP to 500 requests per `window` (here, per 1 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

exports.limiterOpenAI = rateLimit({
  windowMs: 60000 * 60, // 1 hour
  max: 10, // Limit each IP to 20 requests per `window` (here, per 1 hour)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

exports.isAuthenticated = (userType) => async (req, res, next) => {
  try {
    if (!req.headers.authorization) {
      return apiResponse(
        {
          message: MESSAGES.COMMON.PERMISSION_DENIED,
          status: RESPONSE_STATUS.FAIL,
        },
        res,
      );
    }
    const token = req.headers.authorization;
    const { status, data: tokenData } = await verifyToken(token);
    if (status !== RESPONSE_STATUS.SUCCESS) {
      return apiResponse(
        {
          status: RESPONSE_STATUS.UNAUTHORIZED,
          message: MESSAGES.AUTH.INVALID_TOKEN,
        },
        res,
      );
    }
    if (userType && !userType.includes(tokenData.type)) {
      return apiResponse(
        {
          message: MESSAGES.COMMON.PERMISSION_DENIED,
          status: RESPONSE_STATUS.FAIL,
        },
        res,
      );
    }
    if (tokenData.timezone === "America/Ciudad_Juarez") {
      tokenData.timezone = "America/New_York";
    }
    let ip = "";
    if (
      res.req.headers["X-Forwarded-For"] ||
      res.req.headers["x-real-ip"] ||
      res.req.connection.remoteAddress
    ) {
      ip =
        res.req.headers["X-Forwarded-For"] ||
        res.req.headers["x-real-ip"] ||
        res.req.connection.remoteAddress;
    } else {
      ip = res.req.ip;
    }
    tokenData.ip = ip;
    res.locals.tokenData = tokenData;
    res.locals.token = token;
  } catch (error) {
    catchErrorMail(error, "Error from isAuthenticated");
    const responseData = {
      status: RESPONSE_STATUS.UNAUTHORIZED,
      message: MESSAGES.AUTH.INVALID_TOKEN,
    };
    return apiResponse(responseData, res);
  }
  return next();
};

exports.assignId = () => async (req, res, next) => {
  let plateform = "othres";
  req.startTime = new Date();
  if (req.headers.plateform && req.headers) {
    plateform = req.headers.plateform;
  }
  req.plateform = plateform;
  return next();
};
