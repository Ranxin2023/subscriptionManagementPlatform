
import OpenAI from "openai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  try {
    const { messages, today } = req.body ?? {};

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 20 ||
      typeof today !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(today) ||
      !messages.every(
        (m) =>
          m &&
          ["user", "assistant"].includes(m.role) &&
          typeof m.content === "string" &&
          m.content.length <= 2000
      )
    ) {
      return res.status(400).json({
        error: "Invalid request",
      });
    }

    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",

      messages: [
        {
          role: "system",
          content: `
You are an AI subscription management assistant.

Today's date is ${today}.

Extract the following subscription information:
- name
- startDate
- endDate

Rules:
1. Use YYYY-MM-DD for all dates.
2. Calculate the end date if a duration is given.
3. Ask the user if information is missing.
4. Never invent subscription details.
5. Support Chinese and English.
6. End date must not be earlier than start date.
7. Only add local subscription records.

Return action "add" when the user intends to add
a subscription and all information is available.

Otherwise return "ask" or "reply".
          `,
        },
        ...messages,
      ],

      max_completion_tokens: 500,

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

    return res.status(200).json(result);

  } catch (error) {
    console.error(error.message);

    return res.status(500).json({
      error: "Failed to process AI request",
    });
  }
}
