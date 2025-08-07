/* eslint-disable no-await-in-loop */
/* eslint-disable sonarjs/no-duplicate-string */
const axios = require("axios");
const { OpenAI } = require("openai");
const FormData = require("form-data");
const utilsCommon = require("../../utils/common");
const { generateRandomShortId } = require("../../utils/utils");
const {
  setupTwilioWebhook,
  unSetupTwilioWebhook,
  getTwilioPhoneNumbers,
} = require("../../utils/common");
const db = require("../../database/db");
const { MESSAGES } = require("../../constants/messages");

const {
  addRecord,
  updateRecord,
  selectRecords,
} = require("../../helpers/db.helper");

const setupAssistantFromUrl = async (fileId) => {
  try {
    const response = await selectRecords("files", ["file_url"], {
      where: ["id"],
      params: [fileId],
    });

    if (!response.data[0].file_url) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.ASSISTANT.FILE_URL_NOT_FOUND,
      );
    }
    const fileUrl = response.data[0].file_url;
    const { OPENAI_API_KEY } = process.env;
    // OpenAI setup

    const openai = new OpenAI({
      apiKey: OPENAI_API_KEY, // Use your API key from .env
      baseURL: "https://api.openai.com/v1",
    });

    // 1. Download the file from the URL
    const fileResponse = await axios.get(fileUrl, {
      responseType: "arraybuffer", // binary buffer
    });

    const buffer = Buffer.from(fileResponse.data);

    const fileName = fileUrl.split("/").pop(); // use original name if needed

    // Create a form and append the file buffer
    const form = new FormData();
    form.append("file", buffer, fileName);
    form.append("purpose", "assistants");

    const uploadedFile = await axios.post(
      "https://api.openai.com/v1/files",
      form,
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          ...form.getHeaders(),
        },
      },
    );

    const filesId = uploadedFile.data.id;

    // 3. Create a vector store
    const vectorStore = await openai.vectorStores.create({
      name: "URL PDF Store",
    });

    await openai.vectorStores.files.createAndPoll(vectorStore.id, {
      file_id: filesId,
    });

    // 4. Create an assistant
    const assistant = await openai.beta.assistants.create({
      name: "PDF Assistant",
      model: "gpt-4o",
      instructions: `You are a document analysis assistant. Only answer questions using the content from the provided documents.
                            Do not use any external knowledge or make assumptions. 
                            If the answer cannot be found strictly in the uploaded files, respond with:
                            "I can't provide information. It is not covered in the file."
                            `,
      tools: [{ type: "file_search" }],
      tool_resources: {
        file_search: {
          vector_store_ids: [vectorStore.id],
        },
      },
    });

    return {
      assistantId: assistant.id,
      vectorStoreId: vectorStore.id,
    };
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

const updateAssistantWithNewFile = async (fileId, vectorStoreId) => {
  try {
    const response = await selectRecords("files", ["file_url"], {
      where: ["id"],
      params: [fileId],
    });

    if (!response.data[0].file_url) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.ASSISTANT.FILE_URL_NOT_FOUND,
      );
    }

    const fileUrl = response.data[0].file_url;
    const { OPENAI_API_KEY } = process.env;

    const openai = new OpenAI({
      apiKey: OPENAI_API_KEY,
      baseURL: "https://api.openai.com/v1",
    });

    // Download the file
    const fileResponse = await axios.get(fileUrl, {
      responseType: "arraybuffer",
    });
    const buffer = Buffer.from(fileResponse.data);
    const fileName = fileUrl.split("/").pop();

    // Upload file to OpenAI
    const form = new FormData();
    form.append("file", buffer, fileName);
    form.append("purpose", "assistants");

    const uploadedFile = await axios.post(
      "https://api.openai.com/v1/files",
      form,
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          ...form.getHeaders(),
        },
      },
    );

    const newFileId = uploadedFile.data.id;

    // Add the file to existing vector store
    await openai.vectorStores.files.createAndPoll(vectorStoreId, {
      file_id: newFileId,
    });

    return { message: MESSAGES.ASSISTANT.FILE_UPDATED, status: true };
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getAssistantResponse = async (userText, openaiAssistantId) => {
  const { OPENAI_API_KEY } = process.env;
  const openai = new OpenAI({
    apiKey: OPENAI_API_KEY,
    baseURL: "https://api.openai.com/v1",
  });
  try {
    const thread = await openai.beta.threads.create();

    await openai.beta.threads.messages.create(thread.id, {
      role: "user",
      content: userText,
    });

    const run = await openai.beta.threads.runs.create(thread.id, {
      assistant_id: openaiAssistantId,
    });

    let status;
    do {
      await new Promise((res) => {
        setTimeout(res, 1000);
      });
      const runStatus = await openai.beta.threads.runs.retrieve(
        thread.id,
        run.id,
      );
      status = runStatus.status;
    } while (status !== "completed");

    const messages = await openai.beta.threads.messages.list(thread.id);

    return (
      messages.data
        .find((m) => m.role === "assistant")
        ?.content[0]?.text?.value.replace(/【.*?†.*?】/g, "") ||
      "Sorry, I didn't understand that."
    );
  } catch (error) {
    return "Sorry, I didn't understand that.";
  }
};

exports.createAssistant = async (data, tokenData) => {
  try {
    if (
      !data.assistantName ||
      !data.firstMessage ||
      !data.prompt ||
      !data.twilioPhoneNumber ||
      !data.twilioAuthToken ||
      !data.twilioAccountSid ||
      !data.label
    ) {
      return utilsCommon.handleInvalidParams();
    }
    const id = await generateRandomShortId();

    const assistent = await selectRecords(
      "assistant",
      ["twilio_phone_number"],
      {
        where: ["twilio_phone_number"],
        params: [data.twilioPhoneNumber],
      },
    );

    if (assistent.data.length) {
      return utilsCommon.handleSuccess("", MESSAGES.ASSISTANT.ASSISTANT_EXISTS);
    }
    const userPromt =
      "Keep your responses as brief as possible but make every attempt to keep the caller on the phone without being rude. Don't ask more than 1 question at a time. You must add a '•' symbol every 5 to 10 words at natural pauses where your response can be split for text to speech.";
    const fullPrompt = `${data.prompt} ${userPromt}`;

    const record = {
      id,
      user_id: tokenData.id,
      assistant_name: data.assistantName,
      first_message: data.firstMessage,
      prompt: fullPrompt,
      twilio_phone_number: data.twilioPhoneNumber,
      twilio_auth_token: data.twilioAuthToken,
      twilio_account_sid: data.twilioAccountSid,
      label: data.label,
      cts: "NOW()",
      uts: "NOW()",
    };

    if (
      data.googleCalendarId &&
      data.googleClientEmail &&
      data.googlePrivateKey
    ) {
      record.google_calendar_id = data.googleCalendarId;
      record.google_client_email = data.googleClientEmail;
      record.google_private_key = data.googlePrivateKey;
      record.assistant_calling_function_id = data.functionId;
    }

    if (data.fileId) {
      record.file_id = data.fileId;
      const response = await setupAssistantFromUrl(data.fileId);

      if (response.assistantId && response.vectorStoreId) {
        record.openai_assistant_id = response.assistantId;
        record.openai_vector_store_id = response.vectorStoreId;
      }
    }

    const result = await addRecord("assistant", record);

    if (result && result.data.length > 0) {
      await setupTwilioWebhook(data, id);
    }
    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getAssistantList = async (queryParam, tokenData) => {
  try {
    const {
      pageNumber,
      pageSize,
      searchFor = "",
      status = "true",
      columnDisplayValue = "true",
    } = queryParam;

    let { sortBy = "cts", sortOrder = "desc" } = queryParam;

    if (!pageNumber || !pageSize) {
      return utilsCommon.handleInvalidParams();
    }

    const sortColumn = {
      assistant_name: "a.assistant_name",
      twilio_phone_number: "a.twilio_phone_number",
      first_message: "a.first_message",
      prompt: "a.prompt",
      cts: "a.cts",
      label: "a.label",
    };

    if (!sortColumn[sortBy]) {
      return utilsCommon.handleInvalidSorting();
    }

    let limitQuery = "";
    limitQuery = utilsCommon.getPaginationClause({ pageNumber, pageSize });

    let searchCondition = "";
    if (searchFor) {
      searchCondition = ` and  a.assistant_name ilike '%${searchFor.trim()}%'`;
    }

    let statusCondition = "";
    if (status === "true") {
      statusCondition = ` and a.status = true`;
    } else if (status === "false") {
      statusCondition = ` and a.status = false`;
    }

    let columns = "";

    if (columnDisplayValue === "true") {
      columns = `a.id,a.assistant_name,a.first_message,a.prompt,a.twilio_phone_number,a.twilio_auth_token,
                  a.twilio_account_sid,a.cts,a.status,a.label,a.twilio_webook_setup,a.openai_vector_store_id,a.openai_assistant_id,
                  fs.id as fileid,fs.filename`;
    } else {
      columns = `COUNT(a.id) as Full_Count`;
      limitQuery = "";
      sortBy = "";
      sortOrder = "";
    }

    const findQuery = `select ${columns} 
    from assistant as a
    LEFT JOIN files as fs 
    on a.file_id = fs.id 
    where a.user_id = $1 
    ${statusCondition}
    ${searchCondition} 
    ${utilsCommon.getOrderByClause({ sortBy: sortColumn[sortBy], sortOrder })}
    ${limitQuery};`;

    const { rows } = await db.query(findQuery, [tokenData.id]);
    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getAssistantDetails = async (queryParam) => {
  try {
    if (!queryParam.id) {
      return utilsCommon.handleInvalidParams();
    }

    const findQuery = `select 
    id,
    user_id,
    assistant_name,
    first_message,
    prompt,
    twilio_phone_number,
    twilio_auth_token,
    twilio_account_sid,
    label,
    cts,
    uts,
    openai_assistant_id,
    assistant_calling_function_id,
    google_calendar_id,
    google_client_email,
    google_private_key,
    status from assistant where 
    status = true 
    and (id = '${queryParam.id.trim()}' 
    or twilio_phone_number ilike '%${queryParam.id.trim()}%')`;
    const { rows } = await db.query(findQuery);
    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.updateAssistant = async (data) => {
  try {
    if (!data) {
      return utilsCommon.handleInvalidParams();
    }

    const {
      assistantName,
      firstMessage,
      prompt,
      twilioPhoneNumber,
      twilioAuthToken,
      twilioAccountSid,
      label,
      id,
      fileId,
      vectorStoreId,
      openAiAssistnatId,
    } = data;

    if (twilioPhoneNumber) {
      const assistent = await selectRecords(
        "assistant",
        ["twilio_phone_number", "status"],
        {
          where: ["twilio_phone_number"],
          params: [data.twilioPhoneNumber],
        },
      );

      if (assistent.data.length) {
        return utilsCommon.handleSuccess(
          "",
          MESSAGES.ASSISTANT.ASSISTANT_EXISTS,
        );
      }
    }

    let aiAssitantId;
    let vectorId;

    if (!openAiAssistnatId) {
      const response = await setupAssistantFromUrl(data.fileId);

      if (response.assistantId && response.vectorStoreId) {
        aiAssitantId = response.assistantId;
        vectorId = response.vectorStoreId;
      }
    }

    if (fileId && vectorStoreId) {
      await updateAssistantWithNewFile(fileId, vectorStoreId);
    }

    const userPrompt =
      "Keep your responses as brief as possible but make every attempt to keep the caller on the phone without being rude. Don't ask more than 1 question at a time. You must add a '•' symbol every 5 to 10 words at natural pauses where your response can be split for text to speech.";

    const fullPrompt = prompt ? `${prompt} ${userPrompt}` : userPrompt;

    const query = `UPDATE assistant SET 
                    assistant_name = COALESCE($1, assistant_name),
                    first_message = COALESCE($2, first_message),
                    prompt = COALESCE($3, prompt),
                    twilio_phone_number = COALESCE($4, twilio_phone_number),
                    twilio_auth_token = COALESCE($5, twilio_auth_token),
                    twilio_account_sid = COALESCE($6, twilio_account_sid),
                    label = COALESCE($7, label),
                    file_id = COALESCE($8, file_id),
                    openai_assistant_id = COALESCE($9, openai_assistant_id),
                    openai_vector_store_id = COALESCE($10,openai_vector_store_id)
                    WHERE id = $11 RETURNING *;
                    `;

    await db.query(query, [
      assistantName,
      firstMessage,
      fullPrompt,
      twilioPhoneNumber,
      twilioAuthToken,
      twilioAccountSid,
      label,
      fileId,
      aiAssitantId,
      vectorId,
      id,
    ]);

    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.deactivateAssistant = async (data) => {
  try {
    if (!data.id || typeof data.status !== "boolean") {
      return utilsCommon.handleInvalidParams();
    }

    if (data.status === true) {
      await setupTwilioWebhook(data, data.id);
    } else {
      await unSetupTwilioWebhook(data, data.id);
    }

    await updateRecord(
      "assistant",
      {
        status: data.status,
      },
      { id: data.id },
    );
    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.updateAssistantFileId = async (data) => {
  if (!data.assistantid || !data.fileId) {
    return utilsCommon.handleInvalidParams();
  }

  await updateRecord(
    "assistant",
    {
      file_id: data.fileId,
    },
    { id: data.assistantid },
  );

  return utilsCommon.handleSuccess();
};

exports.getAssistantFunction = async () => {
  const response = await selectRecords("assistant_calling_function");

  return utilsCommon.handleSuccess(response.data);
};

exports.twilioPhoneNumbers = async (body) => {
  const { accountSid, authToken } = body;

  if (!accountSid || !authToken) {
    return utilsCommon.handleInvalidParams();
  }

  try {
    const numbers = await getTwilioPhoneNumbers(accountSid, authToken);
    if (numbers.length > 0) {
      return utilsCommon.handleSuccess(numbers);
    }
    return utilsCommon.handleError(numbers);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
