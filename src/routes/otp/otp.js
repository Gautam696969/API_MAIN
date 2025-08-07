const utilsCommon = require("../../utils/common");
const { updateRecord } = require("../../helpers/db.helper");
const { checkEmailIsInUse } = require("../../helpers/users.helper");
const { MESSAGES, RESPONSE_STATUS } = require("../../constants");
const db = require("../../database/db");

const sendOTP = async (body) => {
  const { email } = body;
  // Generate a 4-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000);
  const expiryTime = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

  try {
    // find user is exist in the database
    const user = await checkEmailIsInUse(email);

    if (user.status === RESPONSE_STATUS.FAIL) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.AUTH.USER_NOT_FOUND,
      );
    }

    await updateRecord(
      "users",
      { otp, resetOTPExpires: expiryTime },
      { email },
    );

    const textBody = utilsCommon.emailTemplate("OTP", "OTP", otp);

    // If user is exist in the database, send OTP via email
    const emailData = {
      to: email,
      subject: MESSAGES.EMAIL_SUBJECT.SEND_OTP,
      text: textBody,
    };

    await utilsCommon.callMsApiCalForSendEmail(emailData);

    return utilsCommon.handleSuccess("", MESSAGES.OTP.SENT);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

const resendOTP = async (body) => {
  const { email } = body;
  // Generate a 4-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000);
  const expiryTime = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

  if (!email) {
    return utilsCommon.handleInvalidParams();
  }

  try {
    await updateRecord(
      "users",
      { otp, resetOTPExpires: expiryTime },
      { email },
    );

    const textBody = utilsCommon.emailTemplate("OTP", "OTP", otp);

    // If user is exist in the database, send OTP via email
    const emailData = {
      to: email,
      subject: MESSAGES.EMAIL_SUBJECT.SEND_OTP,
      text: textBody,
    };

    await utilsCommon.callMsApiCalForSendEmail(emailData);

    return utilsCommon.handleSuccess("", MESSAGES.OTP.SENT);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

const verifyOTP = async (body) => {
  const { email, otp } = body;
  // convert otp string to number
  const otpWithNumberDataType = Number(otp);

  try {
    const query = `select email, otp, resetOTPExpires from users
where email = $1 and otp = $2 and resetOTPExpires > 'NOW()'`;

    const { rows } = await db.query(query, [email, otpWithNumberDataType]);

    if (!rows.length) {
      return utilsCommon.handleErrorWithErrorMessage(MESSAGES.OTP.INVALID);
    }

    await updateRecord(
      "users",
      { otp: null, resetotpexpires: null },
      { email },
    );

    return utilsCommon.handleSuccess({}, MESSAGES.OTP.VERIFIED);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

module.exports = { sendOTP, verifyOTP, resendOTP };
