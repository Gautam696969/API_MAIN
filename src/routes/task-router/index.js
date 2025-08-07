const express = require("express");

const taskRouter = express.Router();
const { API_URLS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const {
  startOutgoingCall,
  recordingsCallback,
  getCallLogs,
  getCallRecording,
  getAssistant,
} = require("./outgoing-call");

taskRouter.post(
  API_URLS.START_OUTGOING_CALL,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await startOutgoingCall(req.body, res.locals.tokenData), res),
);

taskRouter.post(API_URLS.RECORDING_CALL_CALLBACK, async (req, res) =>
  apiResponse(await recordingsCallback(req.body, res.locals.tokenData), res),
);

taskRouter.get(
  API_URLS.CALL_LOGS,
  isAuthenticated(["super_admin", "user"]),
  async (req, res) =>
    apiResponse(await getCallLogs(req.query, res.locals.tokenData), res),
);

taskRouter.get(
  API_URLS.CALL_RECORDINGS,
  isAuthenticated(["super_admin", "user"]),
  async (req, res) =>
    apiResponse(await getCallRecording(req.query, res.locals.tokenData), res),
);

taskRouter.get(API_URLS.ASSISTANT, isAuthenticated(), async (req, res) =>
  apiResponse(await getAssistant(req.query, res.locals.tokenData), res),
);

module.exports = taskRouter;
