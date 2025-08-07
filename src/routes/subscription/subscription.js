const { selectRecords } = require("../../helpers/db.helper");
const utilsCommon = require("../../utils/common");

exports.getSubscriptionPriceList = async () => {
  try {
    const subscriptionPlans = await selectRecords("subscription");
    if (subscriptionPlans.data.length > 0) {
      return utilsCommon.handleSuccess(subscriptionPlans.data);
    }
    return utilsCommon.handleDataNotFound();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
