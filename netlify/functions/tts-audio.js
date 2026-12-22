
import { createSign } from "node:crypto";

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
    const serviceAccountText =
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON;

    if (!serviceAccountText) {
      return send({
        error: "GOOGLE_SERVICE_ACCOUNT_JSON missing"
      }, 500);
    }

    const serviceAccount = JSON.parse(serviceAccountText);

    const { text, voiceName = "Fola", style } =
      await request.json();

    if (!text || typeof text !== "string") {
      return send({
        error: "कहानी का टेक्स्ट जरूरी है।"
      }, 400);
    }

    if (text.length > 20000) {
      return send({
        error: "कहानी को छोटे हिस्सों में भेजें।"
      }, 400);
    }

    const base64url = (value) =>
      Buffer.from(value).toString("base64url");

    const now = Math.floor(Date.now() / 1000);

    const jwtHeader = {
      alg: "RS256",
      typ: "JWT"
    };

    const jwtClaim = {
      iss: serviceAccount.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600
    };

    const unsignedToken =
      base64url(JSON.stringify(jwtHeader)) + "." +
      base64url(JSON.stringify(jwtClaim));

    const signer = createSign("RSA-SHA256");
    signer.update(unsignedToken);
    signer.end();

    const signature = signer.sign(
      serviceAccount.private_key,
      "base64url"
    );

    const jwt = unsignedToken + "." + signature;

    const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          grant_type:
            "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: jwt
        })
      }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      return send({
        error: tokenData.error_description ||
          tokenData.error ||
          "Google authentication failed"
      }, 502);
    }

    const projectId = serviceAccount.project_id;

    const response = await fetch(
      `https://aiplatform.googleapis.com/v1/projects/${projectId}/locations/global/publishers/google/models/gemini-3.8-flash-tts:generateContent`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${tokenData.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text,
              speechMetadata: {
                style: style ||
                  "Warm, sweet, expressive Hindi female storytelling voice. Clear pronunciation and gentle emotions."
              }
            }]
          }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                voice: voiceName
              }
            }
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return send({
        error: result.error?.message ||
          "Google TTS failed"
      }, response.status);
    }

    const audioPart =
      result.candidates?.[0]?.content?.parts?.find(
        part => part.inlineData?.data
      );

    if (!audioPart) {
      return send({
        error: "Google से ऑडियो नहीं मिला।"
      }, 502);
    }

    return send({
      success: true,
      filename: "kahani-audio.wav",
      mimeType: audioPart.inlineData.mimeType || "audio/wav",
      audioBase64: audioPart.inlineData.data
    });

  } catch (error) {
    return send({
      error: error.message || "TTS error"
    }, 500);
  }
};
