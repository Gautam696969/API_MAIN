const express = require("express");

const adminUserRoutes = express.Router();
const { API_URLS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const {
  getUserList,
  updateUserStatus,
  getUserDetails,
  getAllData,
} = require("./users");

adminUserRoutes.get(
  API_URLS.USER_LIST,
  isAuthenticated("super_admin"),
  async (req, res) => apiResponse(await getUserList(req.query), res),
);

adminUserRoutes.post(
  API_URLS.UPDATE_USER_STATUS,
  isAuthenticated("super_admin"),
  async (req, res) =>
    apiResponse(await updateUserStatus(req.body, res.locals.tokenData), res),
);

adminUserRoutes.get(API_URLS.USER_DETAILS, async (req, res) =>
  apiResponse(await getUserDetails(req.query), res),
);

adminUserRoutes.get(API_URLS.GET_ALL_DATA, async (req, res) =>
  apiResponse(await getAllData(req.query), res),
);

module.exports = adminUserRoutes;
