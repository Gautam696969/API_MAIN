const express = require("express");
const { API_URLS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const { getSubscriptionPriceList } = require("./subscription");

const subscriptionRoutes = express.Router();

subscriptionRoutes.get(
  API_URLS.GET_SUBSCRIPTION,
  isAuthenticated(),
  async (req, res) => {
    apiResponse(await getSubscriptionPriceList(), res);
  },
);

module.exports = subscriptionRoutes;
