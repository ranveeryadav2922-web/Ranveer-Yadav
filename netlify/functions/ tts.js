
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
      return send({ error: "GEMINI_API_KEY environment variable missing" }, 500);
    }

    const { text, voiceName = "Kore", style } = await request.json();

    if (!text || typeof text !== "string") {
      return send({ error: "कहानी का टेक्स्ट भेजना जरूरी है।" }, 400);
    }

    if (text.length > 20000) {
      return send({ error: "टेक्स्ट बहुत लंबा है। इसे छोटे हिस्सों में भेजें।" }, 400);
    }

    const prompt = `
Speak the following Hindi story in a sweet,
warm, expressive female storytelling voice.
Use clear Hindi pronunciation and natural pauses.
Style: ${style || "lovely, emotional and family friendly"}.

Story:
${text}
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=" +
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
        error: "Google TTS API error",
        details: result.error?.message || "Audio generation failed"
      }, response.status);
    }

    const audioPart = result.candidates?.[0]?.content?.parts
      ?.find(part => part.inlineData?.data);

    if (!audioPart) {
      return send({
        error: "Google ने ऑडियो नहीं भेजा।",
        details: result
      }, 502);
    }

    let audioBuffer = Buffer.from(
      audioPart.inlineData.data,
      "base64"
    );

    const mimeType = audioPart.inlineData.mimeType || "";

    // Add a WAV header if Google returned raw PCM.
    if (mimeType.includes("L16") || mimeType.includes("pcm")) {
      const wavHeader = Buffer.alloc(44);
      const sampleRate = 24000;
      const channels = 1;
      const bitsPerSample = 16;

      wavHeader.write("RIFF", 0);
      wavHeader.writeUInt32LE(36 + audioBuffer.length, 4);
      wavHeader.write("WAVE", 8);
      wavHeader.write("fmt ", 12);
      wavHeader.writeUInt32LE(16, 16);
      wavHeader.writeUInt16LE(1, 20);
      wavHeader.writeUInt16LE(channels, 22);
      wavHeader.writeUInt32LE(sampleRate, 24);
      wavHeader.writeUInt32LE(
        sampleRate * channels * bitsPerSample / 8, 28
      );
      wavHeader.writeUInt16LE(
        channels * bitsPerSample / 8, 32
      );
      wavHeader.writeUInt16LE(bitsPerSample, 34);
      wavHeader.write("data", 36);
      wavHeader.writeUInt32LE(audioBuffer.length, 40);

      audioBuffer = Buffer.concat([wavHeader, audioBuffer]);
    }

    return send({
      success: true,
      message: "हिंदी कहानी का ऑडियो तैयार है!",
      filename: "kahani-audio.wav",
      mimeType: "audio/wav",
      audioBase64: audioBuffer.toString("base64")
    });

  } catch (error) {
    return send({
      error: "TTS function failed",
      details: error.message
    }, 500);
  }
};
