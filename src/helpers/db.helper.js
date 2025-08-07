const db = require("../database/db");
const { handleError, handleSuccess } = require("../utils/common");

const buildWhereClause = (elements) => {
  if (!elements.length) {
    return "";
  }
  const clause = elements
    .map((ele, index) => `${ele} = $${index + 1}`)
    .join(" AND ");
  return `WHERE ${clause}`;
};

const buildOrderClause = (order) => {
  if (!order.length) {
    return "";
  }

  const clause = order
    .map(([column, direction]) => `${column} ${direction}`)
    .join(", ");
  return `ORDER BY ${clause}`;
};

const buildLimitClause = (limit) => (limit ? `LIMIT ${limit}` : "");

const buildOffsetClause = (offset) => (offset ? `OFFSET ${offset}` : "");

const buildSearchClause = (searchFor) => {
  if (!searchFor || !searchFor.length) {
    return "";
  }
  const clause = searchFor
    .map(([column, value]) => `${column} ILIKE '%${value}%'`)
    .join(" AND ");

  return ` and ${clause}`;
};

const selectRecords = async (table, columns = ["*"], options = {}) => {
  try {
    const {
      where = [],
      order = [],
      limit,
      offset,
      params = [],
      searchFor = [],
    } = options;
    const whereClause = buildWhereClause(where);
    const orderClause = buildOrderClause(order);
    const limitClause = buildLimitClause(limit);
    const offsetClause = buildOffsetClause(offset);
    const searchForClause = buildSearchClause(searchFor);

    const query = [
      `SELECT ${columns.join(", ")} FROM ${table}`,
      whereClause,
      searchForClause,
      orderClause,
      limitClause,
      offsetClause,
    ]
      .filter(Boolean)
      .join(" ");
    const { rows } = await db.query(query, params);
    return handleSuccess(rows);
  } catch (error) {
    return handleError(error);
  }
};

const addRecord = async (table, data) => {
  try {
    const keys = Object.keys(data);
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
    const query = `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${placeholders}) RETURNING *`;
    const { rows } = await db.query(query, Object.values(data));
    return handleSuccess(rows);
  } catch (error) {
    return handleError(error);
  }
};

const updateRecord = async (table, data, condition) => {
  try {
    const keys = Object.keys(data);
    let setString = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");
    setString = `${setString}, uts = now()`;
    const conditionKeys = Object.keys(condition);
    const conditionString = conditionKeys
      .map((key, i) => `${key} = $${keys.length + i + 1}`)
      .join(" AND ");

    const query = `UPDATE ${table} SET ${setString} WHERE ${conditionString} RETURNING id`;

    const { rows } = await db.query(query, [
      ...Object.values(data),
      ...Object.values(condition),
    ]);
    return handleSuccess(rows);
  } catch (error) {
    return handleError(error);
  }
};

module.exports = {
  addRecord,
  updateRecord,
  selectRecords,
};
