const express = require("express");
const multer = require("multer");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { API_URLS } = require("../../constants");
const { apiResponse } = require("../../utils/common");
const {
  fileUpload,
  getFiles,
  deleteFiles,
  getFilesForFilesDropdown,
  getFileForCalling,
  getSignedFileUrl,
} = require("./files");

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

const fileRoutes = express.Router();

fileRoutes.post(API_URLS.FILE_UPLOAD, upload.single("file"), async (req, res) =>
  apiResponse(await fileUpload(req.file, req.body, res.locals.tokenData), res),
);

fileRoutes.get(API_URLS.GET_FILES, isAuthenticated(), async (req, res) =>
  apiResponse(await getFiles(req.query, res.locals.tokenData), res),
);

fileRoutes.post(API_URLS.DELETE_FILE, isAuthenticated(), async (req, res) =>
  apiResponse(await deleteFiles(req.body), res),
);

fileRoutes.get(API_URLS.FILES, isAuthenticated(), async (req, res) =>
  apiResponse(
    await getFilesForFilesDropdown(req.query, res.locals.tokenData),
    res,
  ),
);

fileRoutes.get(API_URLS.FILE_CALL, async (req, res) =>
  apiResponse(await getFileForCalling(req.query), res),
);

fileRoutes.post(API_URLS.SIGN_URL, isAuthenticated(), async (req, res) =>
  apiResponse(await getSignedFileUrl(req.body), res),
);

module.exports = fileRoutes;
