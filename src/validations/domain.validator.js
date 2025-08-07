// domainValidator.js
const allowedDomains = [
  "https://avai-dashboard.woycedemo.com/",
  "api.avai.woycedemo.com",
  "https://api.aivachat.io/",
  "api.aivachat.io",
  "localhost",
];

function domainValidator(req, res, next) {
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";

  // Check both Origin and Host headers
  const isAllowed = allowedDomains.some(
    (domain) => origin.includes(domain) || host.includes(domain),
  );

  if (!isAllowed) {
    return res.status(403).json({ error: "Domain not allowed" });
  }
  return next();
}

module.exports = { domainValidator };
