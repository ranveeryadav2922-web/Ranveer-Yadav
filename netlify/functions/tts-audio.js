
export default async (request) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  const send = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  if (request.method !== "POST") {
    return send({ error: "POST request required" }, 405);
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return send({ error: "GEMINI_API_KEY missing" }, 500);
    }

    const {
      text,
      voiceName = "Kore",
      style
    } = await request.json();

    if (!text || typeof text !== "string") {
      return send({ error: "कहानी का टेक्स्ट जरूरी है।" }, 400);
    }

    if (text.length > 20000) {
      return send({ error: "कहानी बहुत लंबी है।" }, 400);
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "gemini-3.8-flash-tts",
          input: [{
            type: "user_input",
            content: [{
              type: "text",
              text,
              annotations: [{
                type: "speech_metadata",
                style: style ||
                  "Warm, sweet, expressive Hindi female storytelling voice. Clear pronunciation and gentle emotions."
              }]
            }]
          }],
          response_format: {
            type: "audio"
          },
          generation_config: {
            speech_config: [
              { voice: voiceName }
            ]
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return send({
        error: result.error?.message ||
          result.message ||
          "Google TTS failed"
      }, response.status);
    }

    const audioPart =
      result.steps
        ?.flatMap(step => step.content || [])
        .filter(part => part.type === "audio" && part.data)
        .pop();

    if (!audioPart?.data) {
      return send({
        error: "Google से ऑडियो नहीं मिला।"
      }, 502);
    }

    return send({
      success: true,
      filename: "kahani-audio.wav",
      mimeType: "audio/wav",
      audioBase64: audioPart.data
    });

  } catch (error) {
    return send({
      error: error.message || "TTS error"
    }, 500);
  }
};
