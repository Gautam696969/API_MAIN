const { signInUserSchema } = require("../validations/users.validation");
const { handleInvalidParams } = require("../utils/common");

exports.loginValidate = () => async (req, res, next) => {
  const { error } = signInUserSchema.validate(req.body);
  if (error) {
    return res.status(400).json(handleInvalidParams(error.details[0].message));
  }
  return next();
};
