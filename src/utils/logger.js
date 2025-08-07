/* eslint-disable no-console */
const status = process.env.LOGS || "disabled";
const env = process.env.ENV || "local";

exports.log = (message) => {
  const cd = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  if (status === "enabled" || env === "local") {
    console.log("INFO: ", cd.toLocaleString(), message);
  }
};
exports.error = (message) => {
  const cd = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  if (status === "enabled") {
    console.log("ERROR: ", cd.toLocaleString(), message);
  }
};
