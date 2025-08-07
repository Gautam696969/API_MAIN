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

const getProfileURL = `/api${API_URLS.GET_PROFILE}`;
const updateProfileURL = `/api${API_URLS.UPDATE_PROFILE}`;

describe('Profile API: ', () => {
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
  describe(`Get Profile API: ${getProfileURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      getAgent(getProfileURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      getAgent(getProfileURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Get Profile', (done) => {
      const data = { id: 'Y15czwTB4Lom1725200526288' };
      getAgent(getProfileURL, data, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });

  describe(`Update Profile API: ${updateProfileURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      postAgent(updateProfileURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      postAgent(updateProfileURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Update Profile', (done) => {
      postAgent(updateProfileURL, mockData.updateProfile, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });
});
