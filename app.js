
const topicEl = document.getElementById("topic");
const makePlan = document.getElementById("makePlan");
const statusText = document.getElementById("statusText");
const progressText = document.getElementById("progressText");
const hero = document.querySelector(".hero");

let savedStory = "";
let completedTasks = new Set();

const tasks = {
  scenes: {
    name: "कार्टून सीन"
  },
  edit: {
    name: "एडिटिंग निर्देश"
  },
  voice: {
    name: "वॉइसओवर स्क्रिप्ट"
  },
  thumbnail: {
    name: "थंबनेल"
  },
  seo: {
    name: "YouTube SEO"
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
  const taskName = task === "story"
    ? "कहानी"
    : tasks[task].name;

  button.disabled = true;
  button.textContent = "AI काम कर रहा है...";
  statusText.textContent = "Gemini " + taskName + " तैयार कर रहा है...";
  result.style.display = "block";
  result.textContent = "कृपया इंतजार करें...";

  try {
    const apiTask = task === "edit" ? "editing" : task;

    const response = await fetch("/.netlify/functions/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        topic,
        task: apiTask,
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
    } else {
      completedTasks.add(task);
    }

    progressText.textContent = completedTasks.size + "/6 तैयार";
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
