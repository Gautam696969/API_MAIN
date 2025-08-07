const express = require("express");

const assitantRoutes = express.Router();
const { API_URLS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const {
  createAssistant,
  getAssistantList,
  getAssistantDetails,
  updateAssistant,
  deactivateAssistant,
  getAssistantFunction,
  twilioPhoneNumbers,
} = require("./assistant");

assitantRoutes.post(
  API_URLS.CREATE_ASSISTANT,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await createAssistant(req.body, res.locals.tokenData), res),
);

assitantRoutes.get(
  API_URLS.GET_ASSISTANT_LIST,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await getAssistantList(req.query, res.locals.tokenData), res),
);

assitantRoutes.get(API_URLS.GET_ASSISTANT_DETAILS, async (req, res) =>
  apiResponse(await getAssistantDetails(req.query, res.locals.tokenData), res),
);

assitantRoutes.post(
  API_URLS.UPDATE_ASSITANT,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await updateAssistant(req.body, res.locals.tokenData), res),
);

assitantRoutes.post(
  API_URLS.DEACTIVATE_ASSISTANT,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await deactivateAssistant(req.body, res.locals.tokenData), res),
);

assitantRoutes.get(
  API_URLS.GET_ASSISTANT_FUNCTION,
  isAuthenticated(),
  async (req, res) => apiResponse(await getAssistantFunction(req), res),
);

assitantRoutes.post(
  API_URLS.PHONE_NUMBERS,
  isAuthenticated(),
  async (req, res) => apiResponse(await twilioPhoneNumbers(req.body), res),
);

module.exports = assitantRoutes;
