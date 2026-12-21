
export default async (request) => {
  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "POST request required" }),
      { status: 405, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const { topic } = await request.json();
    const apiKey = Netlify.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Gemini API key is not configured" }),
        { status: 500 }
      );
    }

    if (!topic || typeof topic !== "string") {
      return new Response(
        JSON.stringify({ error: "कहानी का विषय लिखें" }),
        { status: 400 }
      );
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `तुम जादुई कहानी संसार YouTube चैनल के लेखक हो।
बच्चों और पूरे परिवार के लिए 5-8 मिनट की मौलिक हिंदी कार्टून कहानी लिखो।
महिला की प्यारी हिंदी आवाज के लिए सरल संवाद रखो।
कहानी को सीन के अनुसार बाँटो। हर सीन में दृश्य, किरदारों की गतिविधि, संवाद और नैरेशन दो।
अंत में अच्छी सीख भी दो।
कहानी का विषय: ${topic}`
            }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: data.error?.message || "Gemini request failed" }),
        { status: response.status }
      );
    }

    const story = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    return new Response(
      JSON.stringify({ story }),
      { headers: { "Content-Type": "application/json" } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Request failed. Please try again." }),
      { status: 500 }
    );
  }
};