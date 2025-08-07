const express = require("express");

const profileRoutes = express.Router();
const { API_URLS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const { getProfile, updateProfile } = require("./profile");

profileRoutes.get(API_URLS.GET_PROFILE, isAuthenticated(), async (req, res) =>
  apiResponse(await getProfile(req.query, res.locals.tokenData), res),
);

profileRoutes.post(
  API_URLS.UPDATE_PROFILE,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await updateProfile(req.body, res.locals.tokenData), res),
);

module.exports = profileRoutes;
