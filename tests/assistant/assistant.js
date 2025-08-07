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

const getAssistantURL = `/api${API_URLS.GET_ASSISTANT_LIST}`;
const createAssistantURL = `/api${API_URLS.CREATE_ASSISTANT}`;
const getAssistantDetailsURL = `/api${API_URLS.GET_ASSISTANT_DETAILS}`;
const updateAssistantURL = `/api${API_URLS.UPDATE_ASSITANT}`;
const deactivateAssistantURL = `/api${API_URLS.DEACTIVATE_ASSISTANT}`;

describe('Assisntant API: ', () => {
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

  describe(`Get Assisntant API: ${getAssistantURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      getAgent(getAssistantURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      getAgent(getAssistantURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Get Assisntant', (done) => {
      const data = { pageNumber: 1, pageSize: 10 };
      getAgent(getAssistantURL, data, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });

  describe(`create Assisntant API: ${createAssistantURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      postAgent(createAssistantURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      postAgent(createAssistantURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> create Assisntant', (done) => {
      postAgent(createAssistantURL, mockData.createAssistantData, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });

  describe(`Get Assisntant Details API: ${getAssistantDetailsURL}`, () => {
    it('Fail Case -> Pass invalid Parameters', (done) => {
      getAgent(getAssistantDetailsURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Get Assisntant Details', (done) => {
      const data = { id: 'jSWX6NErSwdl1727869495534' };
      getAgent(getAssistantDetailsURL, data, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });

  describe(`Update Assisntant API: ${updateAssistantURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      postAgent(updateAssistantURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      postAgent(updateAssistantURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Update Assisntant', (done) => {
      postAgent(updateAssistantURL, mockData.updateAssistantData, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });

  describe(`Deactivate Assisntant API: ${deactivateAssistantURL}`, () => {
    it('Fail Case -> Pass invalid token', (done) => {
      postAgent(deactivateAssistantURL, '', mockData.invalidToken, 401)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Fail Case -> Pass invalid Parameters', (done) => {
      postAgent(deactivateAssistantURL, '', this.data.userToken, 400)
        .then(() => done())
        .catch((err) => done(err));
    });
    it('Success Case -> Deactivate Assisntant', (done) => {
      postAgent(deactivateAssistantURL, mockData.deactivateAssistantData, this.data.userToken, 200)
        .then(() => done())
        .catch((err) => done(err));
    });
  });
});
