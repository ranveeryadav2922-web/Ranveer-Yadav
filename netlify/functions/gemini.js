export default async (request) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const send = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  if (request.method !== "POST") {
    return send({ error: "POST request required" }, 405);
  }

  try {
    const { topic } = await request.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return send({ error: "GEMINI_API_KEY नहीं मिली। Netlify Settings जाँचें।" }, 500);
    }

    if (!topic || typeof topic !== "string") {
      return send({ error: "कहानी का विषय लिखें।" }, 400);
    }

    const prompt = `
तुम जादुई कहानी संसार YouTube चैनल के लेखक हो।

बच्चों और पूरे परिवार के लिए 5-8 मिनट की मौलिक हिंदी कार्टून कहानी लिखो।

कहानी में:
1. आकर्षक शुरुआत हो।
2. प्यारे और याद रहने वाले किरदार हों।
3. कम से कम 8 विस्तार से लिखे गए सीन हों।
4. हर सीन में दृश्य, गतिविधि, संवाद और नैरेशन हो।
5. महिला की प्यारी हिंदी आवाज के लिए सरल भाषा हो।
6. अंत में अच्छी सीख हो।

कहानी का विषय: ${topic}
`;

    const apiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }]
        })
      }
    );

    const data = await apiResponse.json();

    if (!apiResponse.ok) {
      return send({
        error: data.error?.message || "Gemini API में समस्या है।"
      }, apiResponse.status);
    }

    const story = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!story) {
      return send({ error: "Gemini ने कहानी नहीं भेजी।" }, 500);
    }

    return send({ story });

  } catch (error) {
    return send({
      error: error.message || "Server में समस्या हुई।"
    }, 500);
  }
};