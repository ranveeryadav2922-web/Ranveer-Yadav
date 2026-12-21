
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
      return send({ error: "GEMINI_API_KEY नहीं मिली।" }, 500);
    }

    if (!topic || typeof topic !== "string") {
      return send({ error: "कहानी का विषय लिखें।" }, 400);
    }

    
const prompt = `
तुम जादुई कहानी संसार YouTube चैनल के मुख्य AI Cartoon Director हो।

कहानी का विषय: ${topic}

बच्चों और पूरे परिवार के लिए 5-8 मिनट की मौलिक हिंदी कार्टून कहानी तैयार करो।

भाग 1: पूरी कहानी और स्क्रिप्ट
- आकर्षक शुरुआत और अंत।
- कम से कम 8 विस्तार से लिखे गए सीन।
- हर सीन में दृश्य, गतिविधि, संवाद और नैरेशन।
- महिला की प्यारी हिंदी आवाज के लिए सरल भाषा।
- अंत में नैतिक शिक्षा।

भाग 2: 8 कार्टून सीन का प्रोडक्शन प्लान

हर सीन में ये जानकारी दो:
1. सीन नंबर और नाम।
2. Image Generation Prompt अंग्रेजी में।
3. किरदारों की गतिविधि और चेहरे के भाव।
4. Camera angle और movement।
5. Background और lighting।
6. Scene duration।

किरदारों का रूप हर सीन में एक जैसा रहे:

गोलू: 10 साल का भारतीय कार्टून लड़का,
पीली शर्ट और नीली पैंट।

पिंकी: 8 साल की भारतीय कार्टून लड़की,
गुलाबी फ्रॉक और दो चोटियाँ।

सभी सीन सुंदर 3D family-friendly cartoon style में हों।
हर सीन का अलग वातावरण और दृश्य हो।
कोई सीन छूटना नहीं चाहिए।

आउटपुट हिंदी में हो।
केवल Image Generation Prompts अंग्रेजी में हों।
`;
