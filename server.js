const express = require("express");
const helmet = require("helmet");
const v8 = require("v8");
const cors = require("cors");
const http = require("http");
const WebSocket = require("ws");
const bodyParser = require("body-parser");
const { OpenAI } = require("openai");
const routes = require("./src/routes");
const { addRecord, selectRecords } = require("./src/helpers/db.helper");
const { generateRandomShortId } = require("./src/utils/utils");
const { getAssistantResponse } = require("./src/routes/assistant/assistant");
const { handleUserSpeech } = require("./src/routes/chat/chat");

require("dotenv").config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
// Initialize and configure the express application
async function initializeApp() {
  try {
    const app = express();
    app.use(helmet());
    app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
    app.use(cors());

    app.use([
      cors(),
      bodyParser.json({ limit: "100mb", extended: false }),
      bodyParser.urlencoded({ limit: "100mb", extended: false }),
    ]);

    app.set("port", 5002);

    const server = http.createServer(app);
    const wss = new WebSocket.Server({ server, path: "/chat" });
    wss.on("connection", (ws) => {
      ws.on("message", async (data) => {
        try {
          const body = JSON.parse(data);
          const { message, userId, assistantId, botUserId } = body;

          if (!message || !userId || !assistantId || !botUserId) {
            ws.send(JSON.stringify({ error: "Invalid parameters." }));
            return;
          }

          const assistantRes = await selectRecords("assistant", ["*"], {
            where: ["id"],
            params: [assistantId],
          });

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

          let openaiAssistantResponse;
          let botResponse;
          let calenderResponse;

          const openaiAssistantId = assistantRes.data[0].openai_assistant_id;

          const googleCalenderId = assistantRes.data[0].google_calendar_id;
          const googleClientEmail = assistantRes.data[0].google_client_email;
          const googlePrivateKey = assistantRes.data[0].google_private_key;

          if (openaiAssistantId) {
            openaiAssistantResponse = await getAssistantResponse(
              message,
              openaiAssistantId,
            );
          } else if (
            googleCalenderId &&
            googleClientEmail &&
            googlePrivateKey
          ) {
            const response = await openai.chat.completions.create({
              model: "gpt-4o",
              messages: [
                {
                  role: "system",
                  content:
                    "You are a helpful assistant that books appointments. When the user expresses the intent to book an appointment, ask for the date if it is not already provided. If the user does not mention the time, do not ask for it later. Once the date is provided, respond exactly with this phrase: 'processing your book an appointment' and include the date in the response If time was also provided, include it too. Do not ask again for missing details like time. Respond clearly and helpfully, and always follow the above logic exactly.",
                },
                { role: "user", content: message },
              ],
            });

            const messageContent = response.choices[0]?.message.content;

            const transcript = messageContent
              ?.toLowerCase()
              ?.includes("processing your book an appointment");

            if (transcript) {
              const googleCredentials = {
                googleCalenderId,
                googleClientEmail,
                googlePrivateKey,
              };

              const appointment = await handleUserSpeech(
                messageContent,
                googleCredentials,
              );
              if (appointment === 201) {
                calenderResponse =
                  "Your appointment slot is already booked please provide another slot";
              } else if (appointment) {
                calenderResponse = "Your appointment is booked";
              } else {
                calenderResponse = "Sorry, I couldn't book your appointment.";
              }
            } else {
              calenderResponse = response.choices[0]?.message.content;
            }
          } else {
            const response = await openai.chat.completions.create({
              model: "gpt-4o",
              messages: [
                { role: "system", content: "You are a helpful assistant." },
                { role: "user", content: message },
              ],
            });

            botResponse = response.choices[0].message.content;
          }

          const finalResponse =
            openaiAssistantResponse || botResponse || calenderResponse;

          const ChatResponseId = await generateRandomShortId();

          await addRecord("chat", {
            id: ChatResponseId,
            user_id: userId,
            assistant_id: assistantId,
            text: finalResponse,
            from_user: false,
            bot_user_id: botUserId,
            cts: "NOW()",
            uts: "NOW()",
          });
          ws.send(finalResponse);
        } catch (error) {
          ws.send(
            JSON.stringify({ error: error.message || "Internal error." }),
          );
        }
      });

      ws.on("close", () => {
        console.info("Client disconnected");
      });
    });

    app.use(routes);

    app.get("/api/health", (req, res) => {
      res.status(200).json({
        status: "success",
        message: "working Fine. SuccessFully deployed..",
      });
    });

    app.use((req, res) => {
      res.status(404).json({
        errors: {
          global:
            "Still working on it. Please try again later when we implement it",
        },
      });
    });

    // app.use(logResponseSize());

    server.listen(app.get("port"), () => {
      console.log(`API running on localhost:${app.get("port")}`);
      console.log(
        "total_heap_size:",
        `${v8.getHeapStatistics().total_available_size / 1024 / 1024} -> Total Available Memory in MB`,
      );
    });
  } catch (error) {
    console.log("Error initializing app:", error.message);
  }
}

initializeApp();

process.on("uncaughtException", (err) => {
  console.error("There was an uncaught error", err);
  process.exit(1);
});
