const {
  mockData,
  API_URLS,
} = require('../../src/constants');
const { loginAgent } = require('./agent-service');

const loginURL = `/api${API_URLS.WEB.LOGIN}`;
const login = async () => {
  try {
    const userToken = await loginAgent(loginURL, mockData.userCredentials, 200);
    const superAdminToken = await loginAgent(loginURL, mockData.superAdminCredentials, 200);
    return { userToken, superAdminToken };
  } catch (e) {
    return {
      message: e.message,
    };
  }
};
module.exports = { login };
