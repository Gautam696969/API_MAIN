const bcrypt = require("bcrypt");
const utilsCommon = require("../../utils/common");
const { verifyToken } = require("../../utils/common");
const { MESSAGES, RESPONSE_STATUS } = require("../../constants");

const { updateRecord } = require("../../helpers/db.helper");

exports.resetPassword = async (data) => {
  try {
    const { password, token, id } = data;
    let userID = "";
    userID = id;
    if (!id) {
      if (!token) {
        return {
          message: MESSAGES.COMMON.INVALID_PARAMETERS,
          status: RESPONSE_STATUS.FAIL,
        };
      }
      const verifyTokenResponse = verifyToken(token);
      if (verifyTokenResponse.status === RESPONSE_STATUS.UNAUTHORIZED) {
        return {
          message: MESSAGES.AUTH.INVALID_TOKEN,
          status: RESPONSE_STATUS.FAIL,
        };
      }
      userID = verifyTokenResponse.data.id;
    }
    if (!password || !userID) {
      return utilsCommon.handleInvalidParams();
    }

    await updateRecord(
      "users",
      {
        password: bcrypt.hashSync(password, 10),
      },
      { id: userID },
    );
    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.verifyExpireTokenForResetPassword = async (token) => {
  try {
    if (!token) {
      return utilsCommon.handleInvalidParams();
    }

    const verifyTokenResponse = verifyToken(token);
    if (verifyTokenResponse.status === RESPONSE_STATUS.UNAUTHORIZED) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.AUTH.TOKEN_EXPIRED,
      );
    }
    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
