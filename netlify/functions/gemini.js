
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
    const { topic, task = "story", story = "" } =
      await request.json();

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return send({ error: "GEMINI_API_KEY नहीं मिली।" }, 500);
    }

    if (!topic || typeof topic !== "string") {
      return send({ error: "कहानी का विषय लिखें।" }, 400);
    }

    const instructions = {
      story: `
बच्चों और पूरे परिवार के लिए 5-8 मिनट की मौलिक
हिंदी 3D कार्टून कहानी लिखो।

कहानी में कम से कम 8 पूरे सीन हों।
हर सीन में दृश्य, गतिविधि और संवाद लिखो।
किरदारों के नाम और उनका स्वभाव शुरू में बताओ।
कहानी में भावनाएँ, रोमांच और मजेदार पल हों।
अंत में नैतिक शिक्षा लिखो।

सबसे जरूरी: कहानी के अंत में एक अलग भाग बनाओ:

=== VOICE SCRIPT START ===

इस भाग में पूरी कहानी का बोलने वाला स्क्रिप्ट दो।
हर संवाद और नैरेशन अलग लाइन में लिखो।
हर लाइन की शुरुआत नीचे दिए प्रारूप में हो:

[NARRATOR] कहानी सुनाने वाली महिला की आवाज़ का संवाद।
[GOLU] गोलू का संवाद।
[PINKI] पिंकी का संवाद।
[KING] राजा का संवाद।
[MAGICIAN] जादूगर का संवाद।

कहानी में जितने भी किरदार हों, उनके लिए अलग
अंग्रेज़ी अक्षरों वाला ID बनाओ।
जैसे [LION], [FAIRY], [WITCH] आदि।

नियम:
1. Narrator के लिए हमेशा [NARRATOR] लिखो।
2. हर किरदार का संवाद उसी के ID से शुरू हो।
3. एक लाइन में केवल एक किरदार बोले।
4. संवाद के बीच Narrator की लाइनें भी शामिल करो।
5. सभी सीन और जरूरी संवाद शामिल हों।
6. कोई संवाद या कहानी का हिस्सा न छोड़ो।
7. VOICE SCRIPT में image prompts या editing निर्देश न लिखो।
8. आवाज़ में बोलने योग्य सरल हिंदी इस्तेमाल करो।

=== VOICE SCRIPT END ===

इसके बाद 8 सीन के English image prompts दो।
सभी सीन में किरदारों का रूप एक जैसा रहे।
`,

      scenes: `
नीचे दी गई कहानी के आधार पर ठीक 8 अलग-अलग
कार्टून सीन तैयार करो। हर सीन में English image prompt,
किरदारों की गतिविधि, चेहरे के भाव, camera angle,
background, lighting और duration लिखो।
सभी सीन में किरदारों का रूप एक जैसा रहे।
3D family-friendly cartoon style रखो।
`,

      editing: `
इस कहानी के लिए पूरा वीडियो editing plan बनाओ।
हर सीन का क्रम, duration, transition, camera movement,
zoom, background music और sound effects बताओ।
5-8 मिनट के वीडियो का टाइमलाइन तैयार करो।
`,

      voice: `
इस कहानी का पूरा voice-over script तैयार करो।
Narrator और हर किरदार के संवाद अलग-अलग लिखो।
हर लाइन की शुरुआत [NARRATOR] या संबंधित
किरदार के ID से हो।
कोई जरूरी संवाद या सीन न छोड़ो।
`,

      thumbnail: `
इस कहानी के लिए YouTube thumbnail का शानदार
English image generation prompt बनाओ।
3D cartoon style, आकर्षक किरदार, चमकीले रंग,
भावनात्मक चेहरे और साफ composition रखो।
साथ में हिंदी thumbnail text भी सुझाओ।
`,

      seo: `
इस कहानी के लिए YouTube SEO तैयार करो।
आकर्षक हिंदी title के 3 विकल्प, description,
relevant search keywords, tags, hashtags और
thumbnail text दो। बच्चों और पूरे परिवार को ध्यान में रखो।
`
    };

    if (!instructions[task]) {
      return send({ error: "गलत task चुना गया है।" }, 400);
    }

    const prompt = `
तुम जादुई कहानी संसार YouTube चैनल के AI Cartoon Director हो।

कहानी का विषय: ${topic}

पहले की कहानी:
${story || "अभी उपलब्ध नहीं है।"}

काम:
${instructions[task]}

सभी निर्देशों का पालन करो।
आउटपुट सरल और स्पष्ट हिंदी में दो।
जहाँ English image prompt माँगा गया हो, वह अंग्रेजी में हो।
`;

    let lastError = "Gemini सर्वर व्यस्त है।";

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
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

        if (apiResponse.ok) {
          const output = data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("");

          if (!output) {
            return send({
              error: "Gemini से जवाब खाली मिला।"
            }, 500);
          }

          return send({ story: output });
        }

        lastError = data.error?.message ||
          "Gemini API में समस्या है।";

        const retryable = [429, 500, 502, 503, 504]
          .includes(apiResponse.status);

        if (!retryable || attempt === 3) {
          return send({ error: lastError }, apiResponse.status);
        }

      } catch (error) {
        lastError = error.message || "कनेक्शन में समस्या।";

        if (attempt === 3) {
          return send({ error: lastError }, 500);
        }
      }

      await new Promise(resolve =>
        setTimeout(resolve, attempt * 2000)
      );
    }

    return send({ error: lastError }, 503);

  } catch (error) {
    return send({
      error: error.message || "Server में समस्या हुई।"
    }, 500);
  }
};
