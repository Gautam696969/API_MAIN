const bcrypt = require("bcrypt");
const utilsCommon = require("../../utils/common");
const db = require("../../database/db");
const { MESSAGES, RESPONSE_STATUS } = require("../../constants");
const { generateToken } = require("../../utils/common");
const { dashBoardURL } = require("../../database/db");
const { selectRecords } = require("../../helpers/db.helper");

const getUserData = async (email) => {
  try {
    let checkQuery = "";
    if (email) {
      checkQuery = "SELECT id,email FROM public.users where users.email=$1";
      const { rows } = await db.query(checkQuery, [email]);
      if (rows.length === 0) {
        return {
          message: MESSAGES.COMMON.USER_NOT_EXITS,
          status: RESPONSE_STATUS.FAIL,
        };
      }
      return { status: RESPONSE_STATUS.SUCCESS, data: rows };
    }
    return {
      status: RESPONSE_STATUS.FAIL,
      message: MESSAGES.COMMON.USER_NOT_EXITS,
    };
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.forgetPassword = async (bodyParam) => {
  try {
    const { email } = bodyParam;

    if (!email) {
      return utilsCommon.handleInvalidParams();
    }
    const getUserDataResponse = await getUserData(email);

    if (getUserDataResponse.status === RESPONSE_STATUS.FAIL) {
      return {
        message: getUserDataResponse.message,
        status: RESPONSE_STATUS.FAIL,
      };
    }

    const generateTokenResponse = generateToken(
      {
        email,
        id: getUserDataResponse.data[0].id,
      },
      { expiresIn: "10m" },
    );

    const resetPasswordURL = `${dashBoardURL}/reset-password-email/${generateTokenResponse.data}`;

    const textBody = utilsCommon.emailTemplate(
      "Reset Password",
      "Reset Password Link",
      resetPasswordURL,
    );

    const resetPasswordData = {
      to: email,
      subject: MESSAGES.EMAIL_SUBJECT.RESET_PASSWORD,
      text: textBody,
    };

    await utilsCommon.callMsApiCalForSendEmail(resetPasswordData);

    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.comparePassword = async (body) => {
  try {
    const { email, password } = body;
    if (!email || !password) {
      return utilsCommon.handleInvalidParams();
    }
    const user = await selectRecords("users", ["email", "password"], {
      where: ["email"],
      params: [email],
    });

    if (user.data.length > 0) {
      const isMatch = await bcrypt.compare(password, user.data[0].password);
      if (isMatch) {
        return utilsCommon.handleSuccess("", MESSAGES.AUTH.PASSWORD_MATCH);
      }
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.AUTH.PASSWORD_NOT_MATCH,
      );
    }

    return utilsCommon.handleDataNotFound();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
