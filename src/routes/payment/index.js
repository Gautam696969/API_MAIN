const express = require("express");

const paymentRoutes = express.Router();
const multer = require("multer");
const { API_URLS } = require("../../constants");
const { isAuthenticated } = require("../../middlewares/verifyAuth");
const { apiResponse } = require("../../utils/common");
const {
  makePayment,
  checkPaymentStatusForParticularUser,
  checkoutSession,
  paymentStatus,
  generateInvoice,
  downloadInvoice,
  updateCredit,
  userData,
} = require("./payment");

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

paymentRoutes.post(API_URLS.MAKE_PAYMENT, isAuthenticated(), async (req, res) =>
  apiResponse(await makePayment(req.body, res.locals.tokenData), res),
);

paymentRoutes.get(
  API_URLS.PAYMENT_DETAILS,
  isAuthenticated(),
  async (req, res) => {
    apiResponse(await checkPaymentStatusForParticularUser(req.query), res);
  },
);

paymentRoutes.post(
  API_URLS.PAYMENT_SESSION,
  isAuthenticated(),
  async (req, res) => apiResponse(await checkoutSession(req.body), res),
);

paymentRoutes.get(
  API_URLS.PAYMENT_STATUS,
  isAuthenticated(),
  async (req, res) =>
    apiResponse(await paymentStatus(req.query, res.locals.tokenData), res),
);

paymentRoutes.post(
  API_URLS.PAYMENT_INVOICE,
  isAuthenticated(),
  upload.single("file"),
  async (req, res) =>
    apiResponse(
      await generateInvoice(req.file, req.body, res.locals.tokenData),
      res,
    ),
);

paymentRoutes.post(
  API_URLS.DOWNLOAD_INVOICE,
  isAuthenticated(),
  async (req, res) => apiResponse(await downloadInvoice(req.params), res),
);

paymentRoutes.post(API_URLS.CREDIT, isAuthenticated(), async (req, res) =>
  apiResponse(await updateCredit(req.body), res),
);

paymentRoutes.get(API_URLS.USER, isAuthenticated(), async (req, res) =>
  apiResponse(await userData(req.params), res),
);

module.exports = paymentRoutes;
