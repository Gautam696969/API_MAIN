/* eslint-disable no-console */
const { Pool } = require("pg");
require("dotenv").config();

const pgPool = new Pool({
  user: process.env.POSTGRES_USERNAME,
  host: process.env.POSTGRES_DB_HOST,
  database: process.env.POSTGRES_DB_NAME,
  password: process.env.POSTGRES_PASSWORD,
  port: process.env.POSTGRES_PORT,
  ssl: {
    rejectUnauthorized: false,
  },
});

const jwtPrivateKey = process.env.JWT_PRIVATE_KEY;
const url = process.env.DOMAIN_URL;
const accountSid = process.env.ACCOUNTSID;
const authToken = process.env.AUTHTOKEN;
const twilioPhone = process.env.TWILIO_PHONE;
const webHookUrl = process.env.WEBHOOK_URL;
const dashBoardURL = process.env.DASHBOARD_URL;

module.exports = {
  query: async (text, params, callback) => {
    try {
      return await pgPool.query(text, params, callback);
    } catch (error) {
      console.error("PostgreSQL query error:", error);
      throw new Error(error.message);
    }
  },
  jwtPrivateKey,
  domainUrl: url,
  dashBoardURL,
  accountSid,
  authToken,
  twilioPhone,
  webHookUrl,
};
