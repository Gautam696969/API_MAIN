/* eslint-disable consistent-return */
/* eslint-disable import/extensions */
const { OpenAI } = require("openai");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { v4: uuidv4 } = require("uuid");
const { google } = require("googleapis");
const chrono = require("chrono-node");
const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc.js");
const timezone = require("dayjs/plugin/timezone.js");
const utilsCommon = require("../../utils/common");
const db = require("../../database/db");
const { addRecord, selectRecords } = require("../../helpers/db.helper");
const { generateRandomShortId } = require("../../utils/utils");
const { MESSAGES } = require("../../constants/messages");
const { RESPONSE_STATUS } = require("../../constants/response-status");

dayjs.extend(utc);
dayjs.extend(timezone);

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const bookGoogleCalendarEvent = async (date, summary, googleCredentials) => {
  try {
    const timeZoneForEvent = "Asia/Kolkata";
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: googleCredentials.googleClientEmail,
        private_key: googleCredentials.googlePrivateKey.replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/calendar"],
    });

    await auth.getClient();

    const calendar = google.calendar({ version: "v3", auth });

    const istLocal = dayjs(date).format("YYYY-MM-DD HH:mm:ss");

    const start = dayjs.tz(istLocal, "YYYY-MM-DD HH:mm:ss", timeZoneForEvent);

    const end = start.add(30, "minute");

    const res = await calendar.freebusy.query({
      requestBody: {
        timeMin: start.format(), // slot start time
        timeMax: end.format(), // slot end time
        timeZone: timeZoneForEvent,
        items: [{ id: googleCredentials.googleCalenderId }],
      },
    });

    const busySlots =
      res.data.calendars[googleCredentials.googleCalenderId].busy;

    if (busySlots.length === 0) {
      const event = {
        summary,
        start: {
          dateTime: start.format("YYYY-MM-DDTHH:mm:ss"),
          timeZone: timeZoneForEvent,
        },
        end: {
          dateTime: end.format("YYYY-MM-DDTHH:mm:ss"),
          timeZone: timeZoneForEvent,
        },
      };

      const data = await calendar.events.insert({
        calendarId: googleCredentials.googleCalenderId,
        resource: event,
      });

      return data.status;
    }
    return 201;
  } catch (error) {
    console.error("error inside bookGoogleCalendarEvent", error);
  }
};

// eslint-disable-next-line consistent-return
exports.handleUserSpeech = async (transcript, googleCredentials) => {
  try {
    const parsedDate = chrono.parseDate(transcript);

    let res;
    if (parsedDate) {
      const summary = `Appointment from voice assistant`;
      res = await bookGoogleCalendarEvent(
        parsedDate,
        summary,
        googleCredentials,
      );
    }

    return res;
  } catch (error) {
    console.error("error inside handleUserSpeech", error);
  }
};

exports.createChat = async (body) => {
  const { message, userId, assistantId, botUserId } = body;
  try {
    if (!message || !userId || !assistantId || !botUserId) {
      return utilsCommon.handleInvalidParams();
    }

    const ChatUserid = await generateRandomShortId();

    await addRecord("chat", {
      id: ChatUserid,
      user_id: userId,
      assistant_id: assistantId,
      text: message,
      from_user: true,
      bot_user_id: botUserId,
      cts: "NOW()",
      uts: "NOW()",
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: message },
      ],
    });

    const reply = response.choices[0].message.content;

    const ChatResponseId = await generateRandomShortId();

    await addRecord("chat", {
      id: ChatResponseId,
      user_id: userId,
      assistant_id: assistantId,
      text: reply,
      from_user: false,
      bot_user_id: botUserId,
      cts: "NOW()",
      uts: "NOW()",
    });
    return utilsCommon.handleSuccess(reply);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getChat = async (params) => {
  try {
    const { userId, assistantId, botUserId } = params;
    if (!userId || !assistantId || !botUserId) {
      return utilsCommon.handleInvalidParams();
    }

    const chat = await selectRecords("chat", ["text", "from_user", "uts"], {
      where: ["user_id", "assistant_id", "bot_user_id"],
      params: [userId, assistantId, botUserId],
      order: [["uts", "ASC"]],
    });

    return utilsCommon.handleSuccess(chat.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.createBot = async (body) => {
  const { botName, website, firstMessage, userId, assistantId } = body;
  try {
    if (!botName || !website || !userId || !assistantId || !firstMessage) {
      return utilsCommon.handleInvalidParams();
    }

    const bot = await selectRecords(
      "bot_details",
      ["user_id", "assistant_id"],
      {
        where: ["user_id", "assistant_id"],
        params: [userId, assistantId],
      },
    );

    if (bot.data.length > 0) {
      return {
        status: RESPONSE_STATUS.FAIL,
        message: MESSAGES.CHAT_BOT.BOT_ALREADY_EXISTS,
      };
    }

    const id = await generateRandomShortId();

    const script = `<script src="https://avai-widget.woycedemo.com/embed.js" data-user-id="${userId}" data-assistant-id="${assistantId}"></script>`;

    await addRecord("bot_details", {
      id,
      user_id: userId,
      assistant_id: assistantId,
      bot_name: botName,
      website_name: website,
      script,
      first_message: firstMessage,
      cts: "NOW()",
      uts: "NOW()",
    });

    return utilsCommon.handleSuccess(
      "",
      MESSAGES.CHAT_BOT.BOT_CREATED_SUCCESSFULLY,
    );
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getBotDetails = async (params) => {
  const { assistantId } = params;
  try {
    if (!assistantId) {
      return utilsCommon.handleInvalidParams();
    }

    const bot = await selectRecords("bot_details", ["*"], {
      where: ["assistant_id"],
      params: [assistantId],
    });

    return utilsCommon.handleSuccess(bot.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getBotLists = async (queryParam, tokenData) => {
  try {
    const {
      pageNumber,
      pageSize,
      searchFor = "",
      columnDisplayValue = "true",
    } = queryParam;

    let { sortBy = "cts", sortOrder = "desc" } = queryParam;

    if (!pageNumber || !pageSize) {
      return utilsCommon.handleInvalidParams();
    }

    const sortColumn = {
      bot_name: "cl.bot_name",
      cts: "cl.cts",
      assistant_name: "a.assistant_name",
    };

    if (!sortColumn[sortBy]) {
      return utilsCommon.handleInvalidSorting();
    }

    let limitQuery = "";
    limitQuery = utilsCommon.getPaginationClause({ pageNumber, pageSize });

    let searchCondition = "";
    if (searchFor) {
      searchCondition = ` and  cl.bot_name ilike '%${searchFor.trim()}%'`;
    }

    let columns = "";

    if (columnDisplayValue === "true") {
      columns = `cl.id,cl.user_id,cl.assistant_id,cl.bot_name,cl.website_name,cl.script,cl.cts,cl.uts,a.assistant_name`;
    } else {
      columns = `COUNT(cl.id) as Full_Count`;
      limitQuery = "";
      sortBy = "";
      sortOrder = "";
    }

    const findQuery = `select ${columns} from bot_details cl
    join assistant a on a.id = cl.assistant_id 
    where cl.user_id = $1
    ${searchCondition} 
    ${utilsCommon.getOrderByClause({ sortBy: sortColumn[sortBy], sortOrder })}
    ${limitQuery};`;

    const { rows } = await db.query(findQuery, [tokenData.id]);
    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.addBotUserDetails = async (body) => {
  const { userId, assistantId, fullname, email } = body;

  try {
    if (!userId || !assistantId || !fullname || !email) {
      return utilsCommon.handleInvalidParams();
    }

    const id = await generateRandomShortId();

    const result = await addRecord("bot_user_details", {
      id,
      user_id: userId,
      assistant_id: assistantId,
      fullname,
      email,
      cts: "NOW()",
      uts: "NOW()",
    });

    return utilsCommon.handleSuccess(
      result.data,
      MESSAGES.CHAT_BOT.BOT_USER_ADDED_SUCCESSFULLY,
    );
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getBotUsersAssistantWise = async (params) => {
  const { userId, assistantId } = params;
  try {
    if (!userId || !assistantId) {
      return utilsCommon.handleInvalidParams();
    }

    const botUsers = await selectRecords(
      "bot_user_details",
      ["fullname", "email", "id"],
      {
        where: ["user_id", "assistant_id"],
        params: [userId, assistantId],
      },
    );

    return utilsCommon.handleSuccess(botUsers.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getBotUsersDetails = async (params) => {
  const { id } = params;
  try {
    if (!id) {
      return utilsCommon.handleInvalidParams();
    }

    const botUsers = await selectRecords(
      "bot_user_details",
      ["fullname", "email", "id"],
      {
        where: ["id"],
        params: [id],
      },
    );

    return utilsCommon.handleSuccess(botUsers.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.botChatForAvaiLandingPage = async (body) => {
  const { message } = body;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: message },
      ],
    });

    const reply = response.choices[0].message.content;

    return utilsCommon.handleSuccess(reply);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.botCallingFunctionality = async () => {
  try {
    const res = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-realtime-preview-2024-12-17",
        voice: "alloy",
      }),
    });
    const data = await res.json();
    return utilsCommon.handleSuccess(data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.botCallRecordingFunctionality = async (file, bodyData) => {
  try {
    const { userId, assistantId, botUserId, callStartTime, callDuration } =
      bodyData;

    if (!file || !userId || !assistantId || !botUserId) {
      return utilsCommon.handleInvalidParams();
    }

    const byteToKB = Math.round(file.size / 1024);

    // Generate Random Ids
    const id = await generateRandomShortId();

    // AWS S3 Configuration
    const s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    const myuuid = uuidv4();

    const audioUniqueName = `recording-${userId}-${assistantId}-${botUserId}-${Date.now()}-${myuuid}.webm`;

    // Upload File to S3
    const uploadParams = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: audioUniqueName,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: "public-read",
    };

    await s3.send(new PutObjectCommand(uploadParams));

    // Generate File URL
    const audioUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${audioUniqueName}`;

    const result = await addRecord("bot_users_audio", {
      id,
      user_id: userId,
      assistant_id: assistantId,
      bot_user_id: botUserId,
      audio_url: audioUrl,
      audioname: audioUniqueName,
      audiosize: byteToKB,
      start_time: callStartTime,
      duration: callDuration,
    });

    if (!result.data.length) {
      return utilsCommon.handleDataNotFound();
    }

    return utilsCommon.handleSuccess("", MESSAGES.CHAT_BOT.BOT_RECORDING);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getBotCallLogs = async (queryParam) => {
  try {
    const {
      pageNumber,
      pageSize,
      userId,
      columnDisplayValue = true,
      searchFor = "",
      assistantId,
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

    const sortColumn = {
      audioname: "cl.audioname",
      assistant_name: "a.assistant_name",
      duration: "cl.duration",
      start_time: "cl.start_time",
      cts: "cl.cts",
    };
    if (!sortColumn[sortBy]) {
      return utilsCommon.handleInvalidSorting();
    }

    let columns = "";

    if (columnDisplayValue === "true") {
      columns = `cl.id,cl.user_id,cl.assistant_id,cl.bot_user_id,cl.audio_url,cl.audioname,cl.audiosize,cl.cts,cl.start_time,cl.duration,
    a.assistant_name`;
    } else {
      columns = `COUNT(cl.id) as Full_Count`;
      limitQuery = "";
      sortBy = "";
      sortOrder = "";
    }

    const findQuery = `select ${columns}
    from
    bot_users_audio cl
    join assistant a on a.id = cl.assistant_id
    where cl.user_id = '${userId}'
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

// module.exports = { bookGoogleCalendarEvent, handleUserSpeech };
