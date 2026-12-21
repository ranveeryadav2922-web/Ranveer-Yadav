
const topicEl = document.getElementById("topic");
const statusText = document.getElementById("statusText");
const makePlan = document.getElementById("makePlan");

const result = document.createElement("pre");
result.style.cssText =
  "white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;background:#211b40;color:white;border-radius:12px;margin-top:16px;";
document.querySelector(".hero").appendChild(result);

makePlan.addEventListener("click", async () => {
  const topic = topicEl.value.trim();

  if (!topic) {
    alert("कहानी का विषय लिखें");
    return;
  }

  makePlan.disabled = true;
  statusText.textContent = "Gemini कहानी लिख रहा है...";
  result.textContent = "कृपया इंतजार करें...";

  try {
    const response = await fetch("/.netlify/functions/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "कहानी नहीं बन पाई");
    }

    result.textContent = data.story || "कोई कहानी नहीं मिली";
    statusText.textContent = "कहानी तैयार है!";
  } catch (error) {
    result.textContent = "त्रुटि: " + error.message;
    statusText.textContent = "कनेक्शन में समस्या";
  } finally {
    makePlan.disabled = false;
  }
});