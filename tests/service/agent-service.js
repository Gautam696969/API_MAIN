/* eslint-disable no-console */
/* eslint-disable max-len */
const request = require('supertest');
const should = require('should');
const app = require('../../test');
const {
  RESPONSE_STATUS,
} = require('../../src/constants');
const logger = require('../../src/utils/logger');

const agent = request.agent(app);

const loginAgent = async (url, data, responseCode) => new Promise((resolve, reject) => {
  try {
    agent
      .post(url)
      .send(data)
      .expect(responseCode)
      .end((err, res) => {
        if (err) {
          logger.log(res.text);
          return reject(err);
        }
        return resolve(res.body.data.token);
      });
  } catch (e) {
    reject(e);
  }
});

// eslint-disable-next-line no-async-promise-executor
const getAgent = async (url, data, token, responseCode) => new Promise(async (resolve, reject) => {
  try {
    agent
      .get(url.trim())
      .set('Authorization', token)
      .query(data)
      .expect(responseCode)
      .expect('Content-type', /json/)
      .end((err, res) => {
        if (err) {
          logger.log(res.text);
          return reject(err);
        }
        res.status.should.equal(responseCode);
        if (responseCode === 200) {
          res.body.status.should.equal(RESPONSE_STATUS.SUCCESS);
        } else if (responseCode === 401) {
          res.body.status.should.equal(RESPONSE_STATUS.UNAUTHORIZED);
        }
        return resolve(true);
      });
  } catch (e) {
    reject(e);
  }
});

const postAgent = async (url, data, token, responseCode) => new Promise((resolve, reject) => {
  try {
    agent
      .post(url.trim())
      .send(data)
      .set('Authorization', token)
      .expect(responseCode)
      .expect('Content-type', /json/)
      .end((err, res) => {
        if (err) {
          logger.log(res.text);
          return reject(err);
        }
        res.status.should.equal(responseCode);
        if (responseCode === 200) {
          res.body.status.should.equal(RESPONSE_STATUS.SUCCESS);
        } else if (responseCode === 401) {
          res.body.status.should.equal(RESPONSE_STATUS.UNAUTHORIZED);
        }
        return resolve(res);
      });
  } catch (e) {
    reject(e);
  }
});

const putAgent = async (url, data, token, responseCode) => new Promise((resolve, reject) => {
  try {
    agent
      .put(url.trim())
      .send(data)
      .set('Authorization', token)
      .expect(responseCode)
      .expect('Content-type', /json/)
      .end((err, res) => {
        if (err) {
          logger.log(res.text);
          return reject(err);
        }
        res.status.should.equal(responseCode);
        if (responseCode === 200) {
          res.body.status.should.equal(RESPONSE_STATUS.SUCCESS);
        } else if (responseCode === 401) {
          res.body.status.should.equal(RESPONSE_STATUS.UNAUTHORIZED);
        }
        return resolve();
      });
  } catch (e) {
    reject(e);
  }
});

const deleteAgent = async (url, queryparams, token, responseCode) => new Promise((resolve, reject) => {
  try {
    agent
      .delete(url.trim())
      .set('Authorization', token)
      .query(queryparams)
      .expect(responseCode)
      .expect('Content-type', /json/)
      .end((err, res) => {
        if (err) {
          logger.log(res.text);
          return reject(err);
        }
        res.status.should.equal(responseCode);
        if (responseCode === 200) {
          res.body.status.should.equal(RESPONSE_STATUS.SUCCESS);
        } else if (responseCode === 401) {
          res.body.status.should.equal(RESPONSE_STATUS.UNAUTHORIZED);
        }
        return resolve();
      });
  } catch (e) {
    reject(e);
  }
});
function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

module.exports = {
  getAgent,
  loginAgent,
  postAgent,
  putAgent,
  deleteAgent,
  sleep,
};
