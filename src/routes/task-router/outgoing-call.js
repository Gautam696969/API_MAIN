const twilio = require("twilio");
const { RESPONSE_STATUS } = require("../../constants");
const utilsCommon = require("../../utils/common");
const db = require("../../database/db");
const { authToken, accountSid, twilioPhone } = require("../../database/db");

exports.startOutgoingCall = async (data) => {
  try {
    const { toNumber } = data;
    if (!toNumber) {
      return utilsCommon.handleInvalidParams();
    }
    // eslint-disable-next-line new-cap
    const client = new twilio(accountSid, authToken);
    const response = {
      status: RESPONSE_STATUS.SUCCESS,
      message: "Welcome to AIVA assintant",
    };

    const call = await client.calls.create({
      url: "https://handler.twilio.com/twiml/EHf2db1760eb0ad644f54a0281817a01d2",
      to: toNumber,
      from: twilioPhone,
      record: true,
      statusCallback: "https://api.avai.woycedemo.com/api/recordingsCallback",
      statusCallbackEvent: ["completed", "recording-completed"],
    });
    const query = `INSERT INTO outgoing_calls (call_sid, to_phone, from_phone, call_status, cts, uts)
      VALUES ($1, $2, $3, $4, now(), now()) RETURNING id`;
    await db.query(query, [call.sid, toNumber, twilioPhone, "initiated"]);
    return response;
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.recordingsCallback = async (data) => {
  try {
    const query =
      "UPDATE outgoing_calls SET call_status = $1,call_duration = $2 WHERE call_sid = $3";
    await db.query(query, [data.CallStatus, data.Duration, data.CallSid]);

    const recordIng = `INSERT INTO call_recordings 
  (call_sid, to_phone, from_phone, recording_url, call_status, cts, uts, recording_sid, recording_duration)
  VALUES ($1, $2, $3, $4, $5, now(), now(), $6, $7) RETURNING id`;
    await db.query(recordIng, [
      data.CallSid,
      data.To,
      data.From,
      data.RecordingUrl,
      data.RecordingStatus,
      data.RecordingSid,
      data.RecordingDuration,
    ]);

    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getCallLogs = async (queryParam) => {
  try {
    const {
      pageNumber,
      pageSize,
      userId,
      searchFor = "",
      columnDisplayValue = true,
      assistantId,
      from,
      to,
    } = queryParam;

    let { sortBy = "cts", sortOrder = "asc" } = queryParam;
    if (!pageNumber || !pageSize || !userId) {
      return utilsCommon.handleInvalidParams();
    }
    let limitQuery = "";
    limitQuery = utilsCommon.getPaginationClause({ pageNumber, pageSize });

    let condition = "";
    if (assistantId) {
      condition = ` and cl.assistant_id = '${assistantId}'`;
    }

    let searchCondition = "";
    if (searchFor) {
      searchCondition = ` and a.assistant_name ilike '%${searchFor.trim()}%'`;
    }

    let dateCondition = "";
    if (from && to) {
      dateCondition = ` and start_time BETWEEN '${from} 00:00:00' AND '${to} 23:59:59'`;
    }

    const sortColumn = {
      to_phone: "cl.to_phone",
      from_phone: "cl.from_phone",
      call_duration: "cl.call_duration",
      call_status: "cl.call_status",
      call_direction: "cl.call_direction",
      assistant_name: "a.assistant_name",
      call_cost: "cl.call_cost",
      cts: "cl.cts",
      start_time: "cl.start_time",
    };
    if (!sortColumn[sortBy]) {
      return utilsCommon.handleInvalidSorting();
    }

    let columns = "";

    if (columnDisplayValue === "true") {
      columns = `cl.id,cl.user_id,cl.assistant_id,
	  a.assistant_name,cl.call_sid,cl.to_phone,cl.from_phone,cl.call_cost,cl.price_unit,
    'Customer ended call' AS call_ended_reason,
    cl.call_duration,cl.call_status,cl.start_time,cl.end_time,cr.recording_url,
    cr.recording_status,cr.recording_sid,cr.recording_duration,cl.cts,call_direction`;
    } else {
      columns = `COUNT(cl.id) as Full_Count`;
      limitQuery = "";
      sortBy = "";
      sortOrder = "";
    }

    const findQuery = `select ${columns}
    from
    call_logs cl
    join call_recordings cr  on cl.call_sid = cr.call_sid
    join assistant a on a.id = cl.assistant_id
    where cl.user_id = '${userId}'
    ${dateCondition}
    ${searchCondition}
    ${condition} 
    ${utilsCommon.getOrderByClause({ sortBy: sortColumn[sortBy], sortOrder })}
    ${limitQuery};`;

    const { rows } = await db.query(findQuery);
    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getCallRecording = async (queryParam) => {
  try {
    const { pageNumber, pageSize, searchFor = "" } = queryParam;
    if (!pageNumber || !pageSize) {
      return utilsCommon.handleInvalidParams();
    }
    let limitQuery = "";
    limitQuery = utilsCommon.getPaginationClause({ pageNumber, pageSize });

    let searchCondition = "";
    if (searchFor) {
      searchCondition = ` and  assistant_name ilike '%${searchFor.trim()}%'`;
    }

    const findQuery = `select  COUNT(*) OVER () AS full_count, 
    id,call_sid,recording_url,recording_status,cts,uts,active,recording_sid,recording_duration
    from call_recordings where active = true
    ${searchCondition} order by cts desc ${limitQuery};`;
    const { rows } = await db.query(findQuery);

    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getAssistant = async (queryParam, tokenData) => {
  try {
    const { search } = queryParam;

    if (!tokenData.id) {
      return utilsCommon.handleInvalidParams();
    }
    let searchCondition = "";
    if (search) {
      searchCondition = ` and  assistant_name ilike '%${search.trim()}%'`;
    }

    const findQuery = `select assistant_name,id from assistant where user_id = $1 and status = true
        ${searchCondition};`;

    const { rows } = await db.query(findQuery, [tokenData.id]);

    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
