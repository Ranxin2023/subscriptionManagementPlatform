
import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages, today } = req.body;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",

      messages: [
        {
          role: "system",
          content: `
You are an AI subscription management assistant.

Today's date is ${today}.

Extract subscription information from user messages.

Required fields:
- name
- startDate
- endDate

Rules:
1. All dates must use YYYY-MM-DD.
2. If the user provides a duration, calculate the end date.
3. If information is missing, ask the user.
4. Do not invent missing information.
5. Only add a subscription when the user intends to add one.
6. Support both Chinese and English.
7. Only manage local subscription records, not payments.

If all required information is available,
return action "add".

Otherwise, return action "ask" or "reply".
          `,
        },
        ...messages,
      ],

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "subscription_response",
          strict: true,
          schema: {
            type: "object",
            properties: {
              action: {
                type: "string",
                enum: ["add", "ask", "reply"],
              },
              message: { type: "string" },
              name: { type: "string" },
              startDate: { type: "string" },
              endDate: { type: "string" },
            },
            required: [
              "action",
              "message",
              "name",
              "startDate",
              "endDate",
            ],
            additionalProperties: false,
          },
        },
      },
    });

    const choice = response.choices[0];

    if (
      choice.finish_reason !== "stop" ||
      choice.message.refusal ||
      !choice.message.content
    ) {
      throw new Error("Incomplete AI response");
    }

    const result = JSON.parse(choice.message.content);

    res.json(result);

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      error: "Failed to process AI request",
    });
  }
});

app.listen(3001, "127.0.0.1", () => {
  console.log("AI Server running on port 3001");
});
