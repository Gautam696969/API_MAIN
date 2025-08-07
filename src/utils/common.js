const jwt = require("jsonwebtoken");
const fs = require("fs");

const axios = require("axios");
const twilio = require("twilio");
const db = require("../database/db");
const { jwtPrivateKey } = require("../database/db");

const { RESPONSE_STATUS, MESSAGES } = require("../constants");
const { webHookUrl } = require("../database/db");

const XFR = "X-Forwarded-For";

exports.isEmpty = (input) => {
  if (
    input === undefined ||
    input === "" ||
    input === null ||
    input === "null"
  ) {
    return true;
  }
  return !input.replace(/\s/g, "").length;
};

exports.sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

exports.generateToken = (payload, signInOptions = {}) => {
  try {
    const token = jwt.sign({ ...payload }, jwtPrivateKey, {
      ...signInOptions,
    });
    return { status: RESPONSE_STATUS.SUCCESS, data: token };
  } catch (error) {
    return this.handleError(error);
  }
};

exports.verifyToken = (token) => {
  try {
    const decoded = jwt.verify(token, jwtPrivateKey);
    return { status: RESPONSE_STATUS.SUCCESS, data: decoded };
  } catch (error) {
    return { status: RESPONSE_STATUS.UNAUTHORIZED, message: error.message };
  }
};

exports.catchErrorMail = async (data, fun = "") => {
  try {
    const body = `Body:${data.message} ${JSON.stringify(data)},\n`;
    const cts = new Date().getTime();
    const mailOptions = {
      to: this.mailTo,
      subject: `Error in ${process.env.ENV} API: ${data.message} at ${fun} ${new Date(cts).toLocaleString("en-US", { timeZone: "Asia/Kolkata" })}`,
      html: body,
    };

    if (
      process.env.ENV === "staging" ||
      process.env.ENV === "prod" ||
      process.env.ENV === "uat"
    ) {
      // eslint-disable-next-line no-undef
      callMessageMS({
        type: "email",
        sendData: mailOptions,
        subType: "sendEmail",
        dashboardType: "dashboard",
        userType: "patient",
        receiverId: ["hws"],
        receiverAddress: this.mailTo,
        senderId: "HWS",
        attributes: { actionId: 26 },
      });
    }
    return true;
  } catch (error) {
    return this.handleError(error);
  }
};

const getIpAddress = (res) => {
  if (
    res.req.headers[XFR] ||
    res.req.headers["x-real-ip"] ||
    res.req.connection.remoteAddress
  ) {
    return (
      res.req.headers[XFR] ||
      res.req.headers["x-real-ip"] ||
      res.req.connection.remoteAddress
    );
  }
  return res.req.ip;
};

const getId = (res, data) => {
  if (res.req.url === "/web/login") {
    return data;
  }
  if (res.locals.tokenData !== undefined) {
    return res.locals.tokenData;
  }
  return "";
};

const sendErrorEmail = (res, message, ip, id) => {
  const body =
    `Method: ${res.req.method},\n` +
    `URL: ${res.req.headers.host}${res.req.originalUrl},\n` +
    `IP: ${ip},\n` +
    `Body: ${JSON.stringify(res.req.body)},\n` +
    `Query: ${JSON.stringify(res.req.query)},\n` +
    `Authorization: ${JSON.stringify(res.req.rawHeaders)},\n` +
    `Status Code: ${500},\n` +
    `Status MSG: ${RESPONSE_STATUS.ERROR},\n` +
    `ID: ${JSON.stringify(id)}`;
  const mailOptions = {
    to: this.mailTo,
    subject: `Error in ${process.env.ENV ? process.env.ENV : "uat"}: ${message}`,
    html: body,
  };

  if (!/.*:[0-9]*/.test(res.req.headers.host)) {
    // eslint-disable-next-line no-undef
    callMessageMS({
      type: "email",
      sendData: mailOptions,
      subType: "sendEmail",
      dashboardType: "dashboard",
      userType: "patient",
      receiverId: ["hws"],
      receiverAddress: this.mailTo,
      senderId: "HWS",
      attributes: { actionId: 26 },
    });
  }
};

const getErrorMessage = (res, message) => {
  if (/.*:[0-9]*/.test(res.req.headers.host)) {
    return message;
  }
  return MESSAGES.COMMON.SOMETHING_WENT_WRONG;
};

const sendResponse = (
  status,
  message,
  data,
  others,
  responseCode,
  res,
  statusMSG,
) => {
  if (
    status === RESPONSE_STATUS.FAIL &&
    !res.req.url.match("/messages.*") &&
    !res.req.url.match("/getNotificationCounts.*")
  ) {
    return res.status(400).json({
      status,
      message,
      data,
      others,
      responseCode,
    });
  }
  if (status === RESPONSE_STATUS.UNAUTHORIZED) {
    return res.status(401).json({
      status,
      message,
      data,
      others,
      responseCode,
    });
  }
  if (status === RESPONSE_STATUS.ERROR) {
    return res.status(500).json({
      status,
      message: statusMSG,
      data,
      others,
      responseCode,
    });
  }
  if (status === RESPONSE_STATUS.BAD_REQUEST) {
    return res.status(400).json({
      status,
      message,
      data,
      others,
      responseCode,
    });
  }
  if (status === RESPONSE_STATUS.NOT_FOUND) {
    return res.status(404).json({
      status,
      message,
      data,
      others,
      responseCode,
    });
  }
  return res.status(200).json({
    status,
    data,
    message,
    others,
    responseCode,
  });
};

const getStatusMessage = (status, message, res, ip, id) => {
  if (status === RESPONSE_STATUS.FAIL) {
    return message;
  }
  if (status === RESPONSE_STATUS.UNAUTHORIZED) {
    return message;
  }
  if (status === RESPONSE_STATUS.ERROR) {
    sendErrorEmail(res, message, ip, id);
    return getErrorMessage(res, message);
  }
  if (status === RESPONSE_STATUS.NOT_FOUND) {
    return message;
  }
  if (status === RESPONSE_STATUS.SUCCESS) {
    return RESPONSE_STATUS.SUCCESS;
  }
  return "";
};

exports.apiResponse = async (
  { status, data, message, others, responseCode },
  res,
) => {
  let statusMSG = "";
  try {
    const ip = getIpAddress(res);
    const id = getId(res, data);
    statusMSG = getStatusMessage(status, message, res, ip, id);
  } catch (error) {
    return this.handleError(error);
  } finally {
    // Any cleanup code can go here
  }
  return sendResponse(
    status,
    message,
    data,
    others,
    responseCode,
    res,
    statusMSG,
  );
};

exports.commonResponse = async (responseData, res) => {
  const { statusCode, data = "", error = "", tokenData = "" } = responseData;
  let { id } = tokenData;
  let ip = "";
  try {
    if (
      res.req.headers[XFR] ||
      res.req.headers["x-real-ip"] ||
      res.req.connection.remoteAddress
    ) {
      ip =
        res.req.headers[XFR] ||
        res.req.headers["x-real-ip"] ||
        res.req.connection.remoteAddress;
    } else {
      ip = res.req.ip;
    }
    if (res.req.url === "/login") {
      id = responseData.data;
    }
    if (!/.*:[0-9]*/.test(res.req.headers.host) && process.env.ENV === "prod") {
      // eslint-disable-next-line no-undef
      saveRequest(
        res.req.method,
        res.req.headers.host + res.req.originalUrl,
        ip,
        res.req.body,
        res.req.query,
        res.req.rawHeaders,
        statusCode,
        id,
        res.req.startTime,
      );
    }
    return true;
  } catch (e) {
    return this.handleError(e);
  } finally {
    if (statusCode === 500) {
      const body =
        `Method: ${res.req.method},\n` +
        `URL: ${res.req.headers.host}${res.req.originalUrl},\n` +
        `IP: ${ip},\n` +
        `Body: ${JSON.stringify(res.req.body)},\n` +
        `Query: ${JSON.stringify(res.req.query)},\n` +
        `Authorization: ${JSON.stringify(res.req.rawHeaders)},\n` +
        `Status Code: ${500},\n` +
        `Status MSG: ${error},\n` +
        `ID: ${JSON.stringify(id)}`;
      const mailOptions = {
        to: this.mailTo,
        subject: `Error in ${process.env.ENV}: ${error}`,
        html: body,
      };
      if (!/.*:[0-9]*/.test(res.req.headers.host)) {
        // eslint-disable-next-line no-undef
        callMessageMS({
          type: "email",
          sendData: mailOptions,
          subType: "sendEmail",
          dashboardType: "dashboard",
          userType: "patient",
          receiverId: ["hws"],
          receiverAddress: this.mailTo,
          senderId: "HWS",
          attributes: { actionId: 26 },
        });
      }
      // eslint-disable-next-line no-unsafe-finally
      return res.status(500).json(data);
    }
    if (statusCode === 400) {
      // eslint-disable-next-line no-unsafe-finally
      return res.status(400).json(data);
    }
    if (statusCode === 200) {
      // eslint-disable-next-line no-unsafe-finally
      return res.status(200).json(data);
    }
  }
};

exports.readFile = ({ path }) =>
  new Promise((resolve, reject) => {
    fs.readFile(path, "utf8", (error, data) => {
      if (error) {
        reject(error.message);
      }
      resolve(data);
    });
  });

exports.getPublicURLFromAWS = async ({ bucket, key }) => {
  try {
    return `https://${bucket}.s3.amazonaws.com/${key}`;
  } catch (error) {
    return null;
  }
};

exports.handleErrorWithErrorMessage = (errorMessage) => ({
  status: RESPONSE_STATUS.NOT_FOUND,
  message: errorMessage,
});

exports.handleError = (error) => ({
  status: RESPONSE_STATUS.ERROR,
  message: error.message,
});
// Utility function for success response
exports.handleSuccess = (data = "", messages = "") => ({
  status: RESPONSE_STATUS.SUCCESS,
  message: messages,
  data,
});

// Utility function for invalid parameters
exports.handleInvalidParams = (
  message = MESSAGES.COMMON.INVALID_PARAMETERS_VALUE,
) => ({
  status: RESPONSE_STATUS.FAIL,
  message: MESSAGES.COMMON.INVALID_PARAMETERS_VALUE,
  details_message: message,
});

// Utility function for invalid sorting
exports.handleInvalidSorting = () => ({
  status: RESPONSE_STATUS.FAIL,
  message: MESSAGES.COMMON.INVALID_SORTING,
});

// Utility function for invalid inputs
exports.handleInvalidInput = () => ({
  status: RESPONSE_STATUS.FAIL,
  message: MESSAGES.COMMON.INVALID_INPUT,
});

// Utility function for data not found
exports.handleDataNotFound = () => ({
  status: RESPONSE_STATUS.FAIL,
  message: MESSAGES.COMMON.NO_DATA_FOUND,
});

/**
 * Generates SQL pagination clause
 * @param {number} pageNumber - The page number (default is 1)
 * @param {number} pageSize - The page size (default is 1)
 * @returns {string} - The SQL limit and offset clause
 */
exports.getPaginationClause = ({ pageNumber = 1, pageSize = 1 }) => {
  if (pageSize && +pageSize !== -1) {
    let pageOffset = (pageNumber - 1) * pageSize;
    if (+pageOffset < 0) {
      pageOffset = 0;
    }
    return ` LIMIT ${pageSize} OFFSET ${pageOffset} `;
  }
  return "";
};

exports.getOrderByClause = ({ sortBy = "id", sortOrder = "desc" } = {}) => {
  if (sortBy && sortOrder) {
    return ` ORDER BY ${sortBy} ${sortOrder.toUpperCase()} nulls last`;
  }
  return "";
};

exports.removeOnlineUserBySocketId = async (socketId) => {
  if (socketId) {
    await db.query(`DELETE FROM online_users WHERE socket_id = '${socketId}';`);
  }
};

// eslint-disable-next-line consistent-return
exports.setupTwilioWebhook = async (data, id) => {
  try {
    // eslint-disable-next-line new-cap
    const client = new twilio(data.twilioAccountSid, data.twilioAuthToken);

    const numbers = await client.incomingPhoneNumbers.list({
      phoneNumber: `${data.twilioPhoneNumber}`,
    });

    if (numbers.length > 0) {
      const phoneNumberSid = numbers[0].sid;
      await client.incomingPhoneNumbers(phoneNumberSid).update({
        voiceUrl: webHookUrl,
      });
      if (id) {
        const updateQuery = `update assistant
        set twilio_webook_setup = true, uts = now()
        where id = $1`;
        await db.query(updateQuery, [id]);
      }
      return this.handleSuccess();
    }
  } catch (error) {
    return this.handleError(error);
  }
};

// eslint-disable-next-line consistent-return
exports.unSetupTwilioWebhook = async (data, id) => {
  try {
    // eslint-disable-next-line new-cap
    const client = new twilio(data.twilioAccountSid, data.twilioAuthToken);

    const numbers = await client.incomingPhoneNumbers.list({
      phoneNumber: `${data.twilioPhoneNumber}`,
    });

    if (numbers.length > 0) {
      const phoneNumberSid = numbers[0].sid;
      await client.incomingPhoneNumbers(phoneNumberSid).update({
        voiceUrl: "",
      });

      if (id) {
        const updateQuery = `update assistant
        set twilio_webook_setup = false, uts = now()
        where id = $1`;
        await db.query(updateQuery, [id]);
      }
      return this.handleSuccess();
    }
  } catch (error) {
    return this.handleError(error);
  }
};

exports.getTwilioPhoneNumbers = async (accountSid, authToken) => {
  try {
    // eslint-disable-next-line new-cap
    const client = new twilio(accountSid, authToken);
    const numbers = await client.incomingPhoneNumbers.list();
    return numbers.map((num) => ({
      sid: num.sid,
      phoneNumber: num.phoneNumber,
    }));
  } catch (error) {
    return this.handleError(error);
  }
};

exports.callMsApiCalForSendEmail = async (emailData) => {
  try {
    const url = process.env.CALL_MS_URL;
    const response = await axios.post(`${url}/email/sendMail`, emailData, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 5000,
    });
    if (response.status !== 200) {
      return this.handleErrorWithErrorMessage(MESSAGES.AUTH.API_CALL_FAIL);
    }

    return response;
  } catch (error) {
    return this.handleError(error);
  }
};

exports.emailTemplate = (action, name, data) => {
  let body = "";
  if (name === "OTP") {
    body = ` <p>We received a request for <strong>${action}</strong>:<br/>
                Please use the following <strong>${name}</strong> to proceed:</p>
                <h3><p>Your ${name} is : ${data.toString()}</p></h3>
                <p>This <strong>${name}</strong> is valid for 10 minutes.<br/>
                Please do not share it with anyone for security reasons.<br/>
                If you did not request this, please ignore this email.</p>`;
  } else if (action === "Invoice") {
    body = ` <p>Thank you for your recent purchase. <br/>
                We're pleased to confirm that your credit purchase has been successfully processed.</p>
              <p>A confirmation PDF with the details of your transaction has been attached to this email for your records.</p>
              <p>You can log in to your account to view your current credit balance and transaction history at any time</p>
              <p>If you have any questions or require assistance, please don't hesitate to contact our support team.</p>
                `;
  } else {
    body = ` <p>We received a request for <strong>${action}</strong>:<br/>
                Please use the following <strong>${name}</strong> to proceed:</p>
                <h3><p> Your ${name} is : <a href="${data.toString()}" target="_blank">Link</a></p></h3>
                <p>This <strong>${name}</strong> is valid for 10 minutes.<br/>
                Please do not share it with anyone for security reasons.<br/>
                If you did not request this, please ignore this email.</p>`;
  }

  return `  <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Notification</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                background-color: #f4f4f4;
                margin: 0;
                padding: 0;
            }
            .email-container {
                max-width: 600px;
                margin: 20px auto;
                background: #ffffff;
                padding: 20px;
                border-radius: 8px;
                box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
            }
            .header {
                background-color: #007bff;
                padding: 20px;
                text-align: center;
                border-top-left-radius: 8px;
                border-top-right-radius: 8px;
            }
            .header img {
                width: 100px;
            }
            .content {
                padding: 20px;
                font-size: 16px;
                color: #333;
            }
            .footer {
                background-color: #f8f9fa;
                padding: 15px;
                text-align: center;
                font-size: 14px;
                color: #555;
                border-bottom-left-radius: 8px;
                border-bottom-right-radius: 8px;
            }
            .footer a {
                color: #007bff;
                text-decoration: none;
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <!-- Header -->
            <div class="header">
                <img src="https://avai-dashboard-files.s3.us-east-1.amazonaws.com/Logos/logo.png" alt="Company Logo">
            </div>

            <!-- Email Content -->
            <div class="content">
                <p>Dear User,</p>
                ${body}
                <p>Best regards,</p>
                <p><strong>AIVA AI</strong></p>
            </div>

            <!-- Footer -->
            <div class="footer">
                <p>For support, contact us at <br/> <a href="https://avai-dashboard.woycedemo.com/sign-in" target="_blank">https://avai-dashboard.woycedemo.com/sign-in</a></p>
                <p>&copy; 2025 AIVA AI. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>`;
};
