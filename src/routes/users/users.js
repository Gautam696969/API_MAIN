const utilsCommon = require("../../utils/common");
const db = require("../../database/db");
const { updateRecord, selectRecords } = require("../../helpers/db.helper");
const { MESSAGES } = require("../../constants");

exports.getUserList = async (queryParam) => {
  try {
    const {
      pageNumber,
      pageSize,
      searchFor = "",
      status = true,
      columnDisplayValue = true,
    } = queryParam;

    if (!pageNumber || !pageSize) {
      return utilsCommon.handleInvalidParams();
    }

    let columns = "";
    let searchCondition = "";
    let limitQuery = "";

    if (searchFor) {
      searchCondition = ` and  firstname ilike '%${searchFor.trim()}%'`;
    }

    limitQuery = utilsCommon.getPaginationClause({
      pageNumber,
      pageSize,
    });

    if (columnDisplayValue === "true") {
      columns = `id,
      firstname,
        lastname,
        email,
        phone_number,
        dob,
        gender,
        address,
        city,
        state,
        zipcode,
        country,
        profile_picture_url,
        "role",
        status,
        cts,
        uts,
        email_verified`;
    } else {
      columns = ` COUNT(id) as Full_Count`;
      searchCondition = "";
      limitQuery = "";
    }

    const sql = `select ${columns} from users where status = ${status} and role <> 'super_admin'  ${searchCondition} ${limitQuery}`;

    const result = await db.query(sql);
    return utilsCommon.handleSuccess(result.rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.updateUserStatus = async (data) => {
  try {
    if (!data.userId) {
      return utilsCommon.handleInvalidParams();
    }
    const updatedData = await updateRecord(
      "users",
      { status: false },
      { id: data.userId },
    );
    return utilsCommon.handleSuccess(updatedData, MESSAGES.ACCOUNT_BLOCKED);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getUserDetails = async (query) => {
  try {
    if (!query.id) {
      return utilsCommon.handleInvalidParams();
    }
    const user = await selectRecords("users", ["id", "credit"], {
      where: ["id"],
      params: [query.id],
    });
    return utilsCommon.handleSuccess(user.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getAllData = async (query) => {
  try {
    const { userId } = query;

    if (!userId) {
      return utilsCommon.handleInvalidParams();
    }
    const assistantQuery = `SELECT count(id) FROM assistant WHERE user_id = $1 and status = true`;

    const callLogsQuery = `select count(cl.id) as full_count from call_logs cl
                            join assistant a on a.id = cl.assistant_id
                            join call_recordings cr  on cl.call_sid = cr.call_sid
                            where cl.user_id = $1`;
    const filesQuery = `SELECT count(id) FROM files WHERE user_id = $1 AND status = true`;
    const botCallLogsQuery = `SELECT count(cl.id) FROM bot_users_audio cl 
                                join assistant a on a.id = cl.assistant_id 
                                WHERE cl.user_id = $1`;
    const botDetalisQuery = `SELECT count(cl.id) FROM bot_details cl
                              join assistant a on a.id = cl.assistant_id
                              WHERE cl.user_id = $1`;
    const botUserDetailsQuery = `SELECT count(cl.id) FROM bot_user_details cl
                                  join assistant a on a.id = cl.assistant_id
                                  WHERE cl.user_id = $1`;

    const finalQuery = `select (${assistantQuery}) as assistantCount,
    (${callLogsQuery}) as callLogsCount,
    (${filesQuery}) as filesCount,
    (${botCallLogsQuery}) as botCallLogsCount,
    (${botDetalisQuery}) as botDetailsCount,
    (${botUserDetailsQuery}) as botUserDetailsCount`;

    const { rows } = await db.query(finalQuery, [userId]);

    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
