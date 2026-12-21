
const topicEl = document.getElementById("topic");
const makePlan = document.getElementById("makePlan");
const statusText = document.getElementById("statusText");
const progressText = document.getElementById("progressText");
const hero = document.querySelector(".hero");

let savedStory = "";
let completedTasks = new Set();

const tasks = {
  scenes: {
    name: "कार्टून सीन",
    button: "सीन का प्लान तैयार करें",
    progress: 2
  },
  editing: {
    name: "एडिटिंग निर्देश",
    button: "एडिटिंग निर्देश तैयार करें",
    progress: 3
  },
  voice: {
    name: "वॉइसओवर स्क्रिप्ट",
    button: "वॉइसओवर टेक्स्ट तैयार करें",
    progress: 4
  },
  thumbnail: {
    name: "थंबनेल",
    button: "थंबनेल प्रॉम्प्ट तैयार करें",
    progress: 5
  },
  seo: {
    name: "YouTube SEO",
    button: "SEO तैयार करें",
    progress: 6
  }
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

  button.disabled = true;
  button.textContent = "AI काम कर रहा है...";
  statusText.textContent = "Gemini " +
    (task === "story" ? "कहानी" : tasks[task].name) +
    " तैयार कर रहा है...";
  result.textContent = "कृपया इंतजार करें...";

  try {
    const response = await fetch("/.netlify/functions/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        topic,
        task,
        story: savedStory
      })
    });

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
      progressText.textContent = "1/6 तैयार";
    } else {
      completedTasks.add(task);
      const count = completedTasks.size;
      progressText.textContent = count + "/6 तैयार";
    }

    result.textContent = data.story;
    statusText.textContent = "✅ " +
      (task === "story" ? "कहानी" : tasks[task].name) +
      " तैयार है!";

  } catch (error) {
    result.textContent = "त्रुटि: " + error.message;
    statusText.textContent = "कनेक्शन में समस्या";
  } finally {
    button.disabled = false;
    button.textContent = oldText;
  }
}

makePlan.addEventListener("click", () => {
  generate("story", makePlan);
});

document.querySelectorAll("[data-task]").forEach(button => {
  const task = button.dataset.task;

  if (!tasks[task]) return;

  button.addEventListener("click", () => {
    generate(task, button);
  });
});
