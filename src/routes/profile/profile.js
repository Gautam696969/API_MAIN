const utilsCommon = require("../../utils/common");
const db = require("../../database/db");
const { selectRecords } = require("../../helpers/db.helper");
const { checkEmailIsInUse } = require("../../helpers/users.helper");
const { MESSAGES, RESPONSE_STATUS } = require("../../constants");

exports.getProfile = async (queryParam) => {
  try {
    if (!queryParam.id) {
      return utilsCommon.handleInvalidParams();
    }
    const rows = await selectRecords(
      "users",
      [
        "id",
        "firstname",
        "lastname",
        "email",
        "phone_number",
        "dob",
        "gender",
        "address",
        "city",
        "state",
        "zipcode",
        "country",
        "profile_picture_url",
        "role",
        "status",
        "cts",
        "uts",
        "email_verified",
      ],
      {
        where: ["status", "id"],
        params: [true, queryParam.id],
      },
    );
    return utilsCommon.handleSuccess(rows.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.updateProfile = async (data) => {
  try {
    if (!data.id) {
      return utilsCommon.handleInvalidParams();
    }

    if (data.email) {
      const userData = await checkEmailIsInUse(data.email);

      if (userData.status === RESPONSE_STATUS.SUCCESS) {
        return {
          status: RESPONSE_STATUS.FAIL,
          message: MESSAGES.COMMON.EMAIL_IS_IN_USE,
        };
      }
    }

    const updateQuery = `
    UPDATE users
    SET 
        firstname =  COALESCE($1,firstname),
        lastname =  COALESCE($2,lastname),
        phone_number =  COALESCE($3,phone_number),
        email =  COALESCE($4,email)
    WHERE id = $5;
`;
    await db.query(updateQuery, [
      data.firstname,
      data.lastname,
      data.phoneNumber,
      data.email,
      data.id,
    ]);

    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
