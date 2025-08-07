const bcrypt = require("bcrypt");
const db = require("../../database/db");

const utilsCommon = require("../../utils/common");
const { generateRandomShortId } = require("../../utils/utils");
const { MESSAGES, RESPONSE_STATUS } = require("../../constants");
const { generateToken, verifyToken } = require("../../utils/common");

const { addRecord } = require("../../helpers/db.helper");
const { checkEmailIsInUse } = require("../../helpers/users.helper");

exports.signUp = async (data) => {
  try {
    const { displayName, email, password, phone } = data;
    if (!email || !password) {
      return utilsCommon.handleInvalidParams();
    }
    const id = await generateRandomShortId();
    const userData = await checkEmailIsInUse(email);

    if (userData.status === RESPONSE_STATUS.SUCCESS) {
      return {
        status: RESPONSE_STATUS.FAIL,
        message: MESSAGES.COMMON.EMAIL_IS_IN_USE,
      };
    }
    await addRecord("users", {
      id,
      firstname: displayName || null,
      email,
      phone_number: phone || null,
      password: bcrypt.hashSync(password, 10),
      cts: "NOW()",
      uts: "NOW()",
    });
    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.login = async (data) => {
  try {
    const { email, password } = data;
    if (!email || !password) {
      return utilsCommon.handleInvalidParams();
    }
    const users = await db.query(
      `select id,email,password,firstname,lastname,phone_number,role,otp from users
      where status = 'true' and email is not null and password is not null
        and email <> '' and password <> ''
        and email = $1
      `,
      [email],
    );
    if (users.rowCount === 0) {
      return {
        status: RESPONSE_STATUS.FAIL,
        message: MESSAGES.COMMON.USER_NOT_EXITS,
      };
    }
    if (!bcrypt.compareSync(password, users.rows[0].password)) {
      return {
        status: RESPONSE_STATUS.FAIL,
        message: MESSAGES.AUTH.INVALID_PASSWORD,
      };
    }
    const token = generateToken(
      {
        id: users.rows[0].id,
        email: users.rows[0].email,
        firstName: users.rows[0].firstname,
        lastName: users.rows[0].lastname,
        phoneNumber: users.rows[0].phone_number,
        type: users.rows[0].role,
        otp: users.rows[0].otp,
      },
      { expiresIn: "6h" },
    ).data;
    const response = {
      id: users.rows[0].id,
      email: users.rows[0].email,
      firstName: users.rows[0].firstname,
      lastName: users.rows[0].lastname,
      phoneNumber: users.rows[0].phone_number,
      type: users.rows[0].role,
      otp: users.rows[0].otp,
      token,
    };
    return utilsCommon.handleSuccess(response);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.checkToken = async (data) => {
  try {
    return await verifyToken(data.token);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
