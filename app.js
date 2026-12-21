const topicEl = document.getElementById("topic");
const makePlan = document.getElementById("makePlan");
const statusText = document.getElementById("statusText");
const progressText = document.getElementById("progressText");

const hero = document.querySelector(".hero");

const result = document.createElement("section");
result.id = "storyResult";
result.style.cssText = `
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  padding: 18px;
  margin-top: 20px;
  background: #211b40;
  color: white;
  border-radius: 14px;
  line-height: 1.8;
  display: none;
`;
hero.appendChild(result);

makePlan.addEventListener("click", async () => {
  const topic = topicEl.value.trim();

  if (!topic) {
    alert("कहानी का विषय लिखें");
    return;
  }

  makePlan.disabled = true;
  makePlan.textContent = "कहानी बन रही है...";
  statusText.textContent = "Gemini कहानी लिख रहा है...";
  result.style.display = "block";
  result.textContent = "कृपया इंतजार करें...";

  try {
    const response = await fetch("/.netlify/functions/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ topic })
    });

    const responseText = await response.text();

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "सर्वर से JSON के बजाय HTML मिला। Netlify Function की जाँच जरूरी है।"
      );
    }

    if (!response.ok) {
      throw new Error(data.error || "कहानी नहीं बन पाई");
    }

    if (!data.story) {
      throw new Error("Gemini से कहानी खाली मिली।");
    }

    result.textContent = data.story;
    statusText.textContent = "कहानी तैयार है!";
    progressText.textContent = "1/6 तैयार";

  } catch (error) {
    result.textContent = "त्रुटि: " + error.message;
    statusText.textContent = "कनेक्शन में समस्या";
  } finally {
    makePlan.disabled = false;
    makePlan.textContent = "✨ कहानी की तैयारी शुरू करें";
  }
});

// बाकी workflow बटन अभी जुड़े नहीं हैं।
document.querySelectorAll("[data-task]").forEach((button) => {
  button.addEventListener("click", () => {
    alert("यह सुविधा अगले चरण में जोड़ी जाएगी। पहले कहानी बनाने का कनेक्शन ठीक करते हैं।");
  });
});