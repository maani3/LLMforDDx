const OpenAI = require("openai");

function createClient(prefix) {
  const apiKey = process.env[`${prefix}_API_KEY`];
  if (!apiKey) {
    throw new Error(`Missing ${prefix}_API_KEY. Copy .env.example to .env and fill it in.`);
  }

  return new OpenAI({
    apiKey,
    baseURL: process.env[`${prefix}_BASE_URL`] || "https://api.openai.com/v1"
  });
}

async function chatCompletion({ client, model, temperature, messages }) {
  const response = await client.chat.completions.create({
    model,
    temperature,
    messages
  });

  return response.choices[0]?.message?.content || "";
}

module.exports = { createClient, chatCompletion };
