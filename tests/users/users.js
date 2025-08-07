const {
  describe, it, beforeEach, before, after,
} = require('mocha');
const {
  mockData,
  API_URLS,
} = require('../../src/constants');
const { login } = require('../service/login-service');
const { sleep } = require('../service/agent-service');
const { getAgent, postAgent } = require('../service/agent-service');

const getUserURL = `/api${API_URLS.USER_LIST}`;
const updateUserStatusURL = `/api${API_URLS.UPDATE_USER_STATUS}`;

describe('Users API: ', () => {
  before('before Authentication', (done) => {
    login()
      .then((result) => {
        if (result) {
          this.data = result;
        }
        done();
      })
      .catch((err) => done(err));
  });
  after('after Authentication', (done) => {
    login()
      .then((result) => {
        if (result) {
          this.data = result;
        }
        done();
      })
      .catch((err) => done(err));
  });
  beforeEach(async () => {
    await sleep(1000);
  });
  describe(`Get user list API: ${getUserURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      getAgent(getUserURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      getAgent(getUserURL, '', this.data.superAdminToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Get user list', (done) => {
      const data = { pageNumber: 1, pageSize: 10 };
      getAgent(getUserURL, data, this.data.superAdminToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });

  describe(`Update user status API: ${updateUserStatusURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      postAgent(updateUserStatusURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      postAgent(updateUserStatusURL, '', this.data.superAdminToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Update user status', (done) => {
      postAgent(updateUserStatusURL, mockData.updateUserStatus, this.data.superAdminToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });
});
