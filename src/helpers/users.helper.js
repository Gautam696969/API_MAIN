const {
  handleError,
  handleSuccess,
  handleDataNotFound,
} = require("../utils/common");
const { selectRecords } = require("./db.helper");

exports.checkEmailIsInUse = async (email) => {
  try {
    const user = await selectRecords("users", ["email"], {
      where: ["email"],
      params: [email],
    });

    if (user.data.length > 0) {
      return handleSuccess(user);
    }

    return handleDataNotFound();
  } catch (error) {
    return handleError(error);
  }
};
