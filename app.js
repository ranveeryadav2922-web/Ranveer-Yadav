
const topicEl = document.getElementById("topic");
const makePlan = document.getElementById("makePlan");
const statusText = document.getElementById("statusText");
const progressText = document.getElementById("progressText");
const hero = document.querySelector(".hero");

let savedStory = "";
let completedTasks = new Set();
let audioUrl = null;

const tasks = {
  scenes: { name: "कार्टून सीन" },
  edit: { name: "एडिटिंग निर्देश" },
  voice: { name: "वॉइसओवर स्क्रिप्ट" },
  thumbnail: { name: "थंबनेल" },
  seo: { name: "YouTube SEO" }
};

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
`;

result.textContent = "अपना कहानी विषय लिखकर शुरुआत करें।";
hero.appendChild(result);

// Audio section
const audioSection = document.createElement("section");
audioSection.style.cssText = `
  display:none;
  padding:18px;
  margin-top:18px;
  background:#211b40;
  color:white;
  border-radius:14px;
`;

audioSection.innerHTML = `
  <h3>🎙️ हिंदी महिला आवाज़</h3>
  <p id="audioStatus">अपनी कहानी की आवाज़ बनाएं।</p>
  <button id="makeAudio"
    style="padding:12px 18px;border:0;border-radius:10px;cursor:pointer;">
    🎙️ महिला आवाज़ बनाएं
  </button>
  <audio id="storyAudio" controls
    style="display:none;width:100%;margin-top:15px;"></audio>
  <a id="downloadAudio"
    style="display:none;color:#ffd76a;margin-top:15px;"
    download="kahani-audio.wav">
    ⬇️ ऑडियो डाउनलोड करें
  </a>
`;

hero.appendChild(audioSection);

const makeAudio = audioSection.querySelector("#makeAudio");
const audioStatus = audioSection.querySelector("#audioStatus");
const storyAudio = audioSection.querySelector("#storyAudio");
const downloadAudio = audioSection.querySelector("#downloadAudio");

function updateProgress() {
  progressText.textContent = completedTasks.size + "/6 तैयार";
}

async function generate(task, button) {
  const topic = topicEl.value.trim();

  if (!topic) {
    alert("पहले कहानी का विषय लिखें।");
    return;
  }

  if (task !== "story" && !savedStory) {
    alert("पहले पूरी कहानी तैयार करें।");
    return;
  }

  const oldText = button.textContent;
  const taskName = task === "story"
    ? "कहानी"
    : tasks[task].name;

  button.disabled = true;
  button.textContent = "AI काम कर रहा है...";
  statusText.textContent =
    "Gemini " + taskName + " तैयार कर रहा है...";

  result.style.display = "block";
  result.textContent = "कृपया इंतजार करें...";

  try {
    const apiTask = task === "edit" ? "editing" : task;

    const response = await fetch(
      "/.netlify/functions/gemini",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          topic,
          task: apiTask,
          story: savedStory
        })
      }
    );

    const responseText = await response.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error("सर्वर से JSON के बजाय HTML मिला।");
    }

    if (!response.ok) {
      throw new Error(data.error || "AI से जवाब नहीं मिला।");
    }

    if (!data.story) {
      throw new Error("Gemini का जवाब खाली है।");
    }

    if (task === "story") {
      savedStory = data.story;
      completedTasks = new Set(["story"]);

      audioSection.style.display = "block";
      storyAudio.style.display = "none";
      downloadAudio.style.display = "none";
      audioStatus.textContent = "कहानी की आवाज़ बनाने के लिए बटन दबाएं।";

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        audioUrl = null;
      }
    } else {
      completedTasks.add(task);
    }

    updateProgress();
    result.textContent = data.story;
    statusText.textContent = "✅ " + taskName + " तैयार है!";

  } catch (error) {
    result.textContent = "त्रुटि: " + error.message;
    statusText.textContent = "कनेक्शन में समस्या";
  } finally {
    button.disabled = false;
    button.textContent = oldText;
  }
}

// Generate Hindi female voice
async function generateAudio() {
  if (!savedStory) {
    alert("पहले कहानी तैयार करें।");
    return;
  }

  makeAudio.disabled = true;
  makeAudio.textContent = "आवाज़ तैयार हो रही है...";
  audioStatus.textContent =
    "कृपया इंतजार करें। AI आपकी कहानी बोल रहा है...";

  try {
    const response = await fetch(
      "/.netlify/functions/tts-audio",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: savedStory,
          voiceName: "Kore",
          style: "Speak in warm, sweet, expressive Hindi female voice. Use clear pronunciation, gentle emotions and a child-friendly storytelling style."
        })
      }
    );

    const responseText = await response.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error("ऑडियो सर्वर से सही जवाब नहीं मिला।");
    }

    if (!response.ok) {
      throw new Error(data.error || "ऑडियो नहीं बन पाया।");
    }

    if (!data.audioBase64) {
      throw new Error("ऑडियो डेटा खाली मिला।");
    }

    const binary = atob(data.audioBase64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const blob = new Blob(
      [bytes],
      { type: data.mimeType || "audio/wav" }
    );

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    audioUrl = URL.createObjectURL(blob);

    storyAudio.src = audioUrl;
    storyAudio.style.display = "block";

    downloadAudio.href = audioUrl;
    downloadAudio.download =
      data.filename || "kahani-audio.wav";
    downloadAudio.style.display = "inline-block";

    audioStatus.textContent =
      "✅ आपकी कहानी की आवाज़ तैयार है!";

    completedTasks.add("voice");
    updateProgress();

    statusText.textContent = "✅ ऑडियो तैयार है!";

  } catch (error) {
    audioStatus.textContent =
      "त्रुटि: " + error.message;
    statusText.textContent = "ऑडियो बनाने में समस्या";
  } finally {
    makeAudio.disabled = false;
    makeAudio.textContent = "🎙️ दोबारा आवाज़ बनाएं";
  }
}

makeAudio.addEventListener("click", generateAudio);

makePlan.addEventListener("click", () => {
  generate("story", makePlan);
});

document.querySelectorAll("[data-task]").forEach(button => {
  const task = button.dataset.task;

  if (task === "story") {
    button.addEventListener("click", () => {
      generate("story", button);
    });
  } else if (tasks[task]) {
    button.addEventListener("click", () => {
      generate(task, button);
    });
  }
});
