
import { createSign } from "node:crypto";

let cachedToken = null;
let tokenExpiry = 0;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const send = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers
  });

function base64url(value) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getAccessToken(credentials) {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const now = Math.floor(Date.now() / 1000);

  const jwtHeader = base64url(JSON.stringify({
    alg: "RS256",
    typ: "JWT"
  }));

  const jwtPayload = base64url(JSON.stringify({
    iss: credentials.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));

  const unsigned = jwtHeader + "." + jwtPayload;

  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);

  const signature = signer.sign(
    credentials.private_key,
    "base64"
  );

  const jwt = unsigned + "." +
    signature.replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

  const response = await fetch(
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
      }),
      signal: AbortSignal.timeout(6000)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error(
      data.error_description || "Google login failed"
    );
  }

  cachedToken = data.access_token;
  tokenExpiry = Date.now() +
    (data.expires_in - 60) * 1000;

  return cachedToken;
}

export default async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers
    });
  }

  if (request.method !== "POST") {
    return send({ error: "POST required" }, 405);
  }

  try {
    const {
      text,
      voiceName = "Kore",
      style = "Warm, sweet, expressive Hindi storytelling voice."
    } = await request.json();

    if (!text || typeof text !== "string") {
      return send({ error: "कहानी का टेक्स्ट जरूरी है।" }, 400);
    }

    if (text.length > 1200) {
      return send({
        error: "एक बार में अधिकतम 1200 अक्षर भेजें।"
      }, 400);
    }

    const rawCredentials =
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON;

    if (!rawCredentials) {
      return send({
        error: "GOOGLE_SERVICE_ACCOUNT_JSON नहीं मिली।"
      }, 500);
    }

    const credentials = JSON.parse(rawCredentials);

    if (
      !credentials.project_id ||
      !credentials.client_email ||
      !credentials.private_key
    ) {
      return send({
        error: "Google service account की जानकारी अधूरी है।"
      }, 500);
    }

    const token = await getAccessToken(credentials);

    const url =
      "https://aiplatform.googleapis.com/v1/projects/" +
      encodeURIComponent(credentials.project_id) +
      "/locations/global/publishers/google/models/" +
      "gemini-3.8-flash-tts:generateContent";

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{
            text,
            speechMetadata: {
              style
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
      }),
      signal: AbortSignal.timeout(21000)
    });

    const result = await response.json();

    if (!response.ok) {
      return send({
        error:
          result.error?.message ||
          "Google TTS में समस्या हुई।"
      }, response.status);
    }

    const audioPart =
      result.candidates?.[0]?.content?.parts
        ?.find(part => part.inlineData?.data);

    if (!audioPart?.inlineData?.data) {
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
      error: error.message || "TTS server error"
    }, 500);
  }
};
