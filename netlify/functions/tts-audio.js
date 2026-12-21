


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

    const { text, voiceName = "Kore", style } =
      await request.json();

    if (!text || typeof text !== "string") {
      return send({ error: "कहानी का टेक्स्ट जरूरी है।" }, 400);
    }

    if (text.length > 20000) {
      return send({ error: "कहानी को छोटे हिस्सों में भेजें।" }, 400);
    }

    const prompt = `
Read this Hindi cartoon story in a sweet,
expressive female storytelling voice.
Use natural pauses and clear Hindi pronunciation.
Style: ${style || "lovely and family friendly"}.

${text}
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-tts:generateContent?key=" +
      encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName
                }
              }
            }
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return send({
        error: result.error?.message || "Google TTS failed"
      }, response.status);
    }

    const audioPart = result.candidates?.[0]?.content?.parts
      ?.find(part => part.inlineData?.data);

    if (!audioPart) {
      return send({ error: "Audio नहीं मिला।" }, 502);
    }

    const audio = Buffer.from(
      audioPart.inlineData.data,
      "base64"
    );

    const sampleRate = 24000;
    const channels = 1;
    const bits = 16;

    const wav = Buffer.alloc(44);

    wav.write("RIFF", 0);
    wav.writeUInt32LE(36 + audio.length, 4);
    wav.write("WAVE", 8);
    wav.write("fmt ", 12);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(channels, 22);
    wav.writeUInt32LE(sampleRate, 24);
    wav.writeUInt32LE(sampleRate * channels * bits / 8, 28);
    wav.writeUInt16LE(channels * bits / 8, 32);
    wav.writeUInt16LE(bits, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(audio.length, 40);

    const finalAudio = Buffer.concat([wav, audio]);

    return send({
      success: true,
      filename: "kahani-audio.wav",
      mimeType: "audio/wav",
      audioBase64: finalAudio.toString("base64")
    });

  } catch (error) {
    return send({
      error: error.message || "TTS error"
    }, 500);
  }
};
