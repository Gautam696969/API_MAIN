const express = require("express");

const chatRoutes = express.Router();
const multer = require("multer");
const { API_URLS } = require("../../constants");
const { limiter } = require("../../helpers/rateLimit.helper");
const { apiResponse } = require("../../utils/common");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const {
  createChat,
  getChat,
  createBot,
  getBotDetails,
  getBotLists,
  addBotUserDetails,
  getBotUsersAssistantWise,
  botChatForAvaiLandingPage,
  botCallingFunctionality,
  botCallRecordingFunctionality,
  getBotCallLogs,
  getBotUsersDetails,
} = require("./chat");
const { domainValidator } = require("../../validations/domain.validator");

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

chatRoutes.post(API_URLS.CHAT, domainValidator, limiter, async (req, res) =>
  apiResponse(await createChat(req.body), res),
);

chatRoutes.get(API_URLS.GET_CHAT, async (req, res) =>
  apiResponse(await getChat(req.params), res),
);

chatRoutes.post(API_URLS.CREATE_BOT, isAuthenticated(), async (req, res) =>
  apiResponse(await createBot(req.body), res),
);

chatRoutes.get(API_URLS.BOT_DETAILS, async (req, res) =>
  apiResponse(await getBotDetails(req.params), res),
);

chatRoutes.get(API_URLS.BOT_LIST, isAuthenticated(), async (req, res) =>
  apiResponse(await getBotLists(req.query, res.locals.tokenData), res),
);

chatRoutes.post(API_URLS.BOT_USER, async (req, res) =>
  apiResponse(await addBotUserDetails(req.body), res),
);

chatRoutes.get(
  API_URLS.BOT_USER_ASSISTANT_WISE,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await getBotUsersAssistantWise(req.params), res),
);

chatRoutes.get(API_URLS.BOT_USER_DETAILS, isAuthenticated(), async (req, res) =>
  apiResponse(await getBotUsersDetails(req.params), res),
);

chatRoutes.post(API_URLS.BOT_CHAT, domainValidator, limiter, async (req, res) =>
  apiResponse(await botChatForAvaiLandingPage(req.body), res),
);

chatRoutes.get(
  API_URLS.BOT_VOICE_SESSION,
  domainValidator,
  limiter,
  async (req, res) => apiResponse(await botCallingFunctionality(req.body), res),
);

chatRoutes.post(
  API_URLS.BOT_CALLING_RECORDING,
  upload.single("audio"),
  async (req, res) =>
    apiResponse(await botCallRecordingFunctionality(req.file, req.body), res),
);

chatRoutes.get(
  API_URLS.BOT_CALL_LOGS,
  isAuthenticated(["super_admin", "user"]),
  async (req, res) =>
    apiResponse(await getBotCallLogs(req.query, res.locals.tokenData), res),
);

module.exports = chatRoutes;
