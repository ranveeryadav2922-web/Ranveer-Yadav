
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
  <h3>🎙️ सभी किरदारों की अलग-अलग आवाज़</h3>
  <p id="audioStatus">अपनी कहानी की आवाज़ बनाएं।</p>
  <button id="makeAudio"
    style="padding:12px 18px;border:0;border-radius:10px;cursor:pointer;">
    🎙️ पूरी कहानी की आवाज़ बनाएं
  </button>
  <audio id="storyAudio" controls
    style="display:none;width:100%;margin-top:15px;"></audio>
  <a id="downloadAudio"
    style="display:none;color:#ffd76a;margin-top:15px;"
    download="kahani-audio.wav">
    ⬇️ पूरी कहानी डाउनलोड करें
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

function releaseAudio() {
  if (audioUrl) {
    URL.revokeObjectURL(audioUrl);
    audioUrl = null;
  }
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
      throw new Error("सर्वर से सही जवाब नहीं मिला।");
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
      audioStatus.textContent =
        "कहानी की आवाज़ बनाने के लिए बटन दबाएं।";

      releaseAudio();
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

// Character voice settings
const voiceMap = {
  NARRATOR: {
    voice: "Kore",
    style: "Warm, sweet, expressive Hindi female narrator. Gentle storytelling."
  },
  GOLU: {
    voice: "Puck",
    style: "Playful, lively, innocent young boy voice speaking Hindi."
  },
  PINKI: {
    voice: "Leda",
    style: "Gentle, youthful, cheerful girl voice speaking Hindi."
  },
  KING: {
    voice: "Gacrux",
    style: "Mature, deep, royal and authoritative Hindi male voice."
  },
  MAGICIAN: {
    voice: "Charon",
    style: "Mysterious, dramatic and slightly deep Hindi male voice."
  },
  LION: {
    voice: "Algenib",
    style: "Strong, rough, powerful animal character voice speaking Hindi."
  },
  FAIRY: {
    voice: "Aoede",
    style: "Soft, magical, sweet and gentle Hindi female voice."
  },
  WITCH: {
    voice: "Fenrir",
    style: "Dramatic, mysterious and energetic character voice speaking Hindi."
  }
};

const extraVoices = [
  "Achernar", "Achird", "Algieba", "Alnilam",
  "Autonoe", "Callirrhoe", "Despina", "Enceladus",
  "Erinome", "Iapetus", "Laomedeia", "Orus",
  "Pulcherrima", "Rasalgethi", "Sadachbia",
  "Sadaltager", "Schedar", "Sulafat",
  "Umbriel", "Vindemiatrix", "Zephyr",
  "Zubenelgenubi"
];

const assignedVoices = new Map();

function getVoice(id) {
  if (voiceMap[id]) return voiceMap[id];

  if (!assignedVoices.has(id)) {
    const used = new Set(
      Object.values(voiceMap).map(v => v.voice)
    );

    const available = extraVoices.filter(
      v => !used.has(v) &&
        !Array.from(assignedVoices.values()).some(x => x.voice === v)
    );

    const voice = available.length
      ? available[assignedVoices.size % available.length]
      : "Puck";

    assignedVoices.set(id, {
      voice,
      style: "Expressive Hindi cartoon character voice. Clear pronunciation and natural emotion."
    });
  }

  return assignedVoices.get(id);
}

// Extract the voice script from the story
function extractVoiceLines(story) {
  const start = "=== VOICE SCRIPT START ===";
  const end = "=== VOICE SCRIPT END ===";

  const a = story.indexOf(start);
  const b = story.indexOf(end);

  if (a === -1 || b === -1 || b <= a) {
    throw new Error(
      "कहानी में Voice Script नहीं मिला। नई कहानी दोबारा बनाएं।"
    );
  }

  const section = story.slice(a + start.length, b);
  const lines = section.split(/\r?\n/);
  const turns = [];

  for (const line of lines) {
    const match = line.trim().match(
      /^\[([A-Z0-9_]+)\]\s*(.*)$/
    );

    if (match && match[2].trim()) {
      turns.push({
        id: match[1],
        text: match[2].trim()
      });
    } else if (line.trim() && turns.length) {
      turns[turns.length - 1].text +=
        " " + line.trim();
    }
  }

  if (!turns.length) {
    throw new Error("आवाज़ के संवाद नहीं मिले।");
  }

  return turns;
}

// Break long dialogue into small requests
function splitText(text, maxLength = 350) {
  const sentences = text.match(/[^।!?]+[।!?]?/g) || [text];
  const chunks = [];
  let current = "";

  for (const sentence of sentences) {
    const part = sentence.trim();
    if (!part) continue;

    if (part.length > maxLength) {
      if (current) {
        chunks.push(current);
        current = "";
      }

      for (let i = 0; i < part.length; i += maxLength) {
        chunks.push(part.slice(i, i + maxLength));
      }
      continue;
    }

    if ((current + " " + part).trim().length > maxLength) {
      if (current) chunks.push(current);
      current = part;
    } else {
      current = (current + " " + part).trim();
    }
  }

  if (current) chunks.push(current);

  return chunks;
}

function makeAudioParts(turns) {
  const parts = [];

  for (const turn of turns) {
    const voice = getVoice(turn.id);
    const chunks = splitText(turn.text);

    for (const chunk of chunks) {
      parts.push({
        text: chunk,
        voiceName: voice.voice,
        style: voice.style
      });
    }
  }

  return parts;
}

// Convert base64 into bytes
function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

// Extract PCM data from a WAV file
function extractWavData(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (
    String.fromCharCode(...bytes.slice(0, 4)) !== "RIFF" ||
    String.fromCharCode(...bytes.slice(8, 12)) !== "WAVE"
  ) {
    throw new Error("Google ने सही WAV ऑडियो नहीं भेजा।");
  }

  let offset = 12;
  let sampleRate = 24000;
  let channels = 1;
  let bits = 16;

  while (offset + 8 <= bytes.length) {
    const name = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );

    const size = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;

    if (name === "fmt ") {
      channels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      bits = view.getUint16(dataStart + 14, true);
    }

    if (name === "data") {
      if (channels !== 1 || bits !== 16) {
        throw new Error("ऑडियो फॉर्मेट मेल नहीं खाता।");
      }

      return {
        pcm: bytes.slice(dataStart, dataStart + size),
        sampleRate,
        channels,
        bits
      };
    }

    offset = dataStart + size + (size % 2);
  }

  throw new Error("WAV में ऑडियो डेटा नहीं मिला।");
}

// Join all PCM clips into one WAV file
function combineWav(clips) {
  if (!clips.length) {
    throw new Error("ऑडियो क्लिप खाली हैं।");
  }

  const sampleRate = clips[0].sampleRate;
  let totalLength = 0;

  for (const clip of clips) {
    if (clip.sampleRate !== sampleRate) {
      throw new Error("ऑडियो की sample rate अलग है।");
    }
    totalLength += clip.pcm.length;
  }

  const output = new Uint8Array(44 + totalLength);
  const view = new DataView(output.buffer);

  const writeText = (offset, text) => {
    for (let i = 0; i < text.length; i++) {
      output[offset + i] = text.charCodeAt(i);
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + totalLength, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, totalLength, true);

  let position = 44;

  for (const clip of clips) {
    output.set(clip.pcm, position);
    position += clip.pcm.length;
  }

  return new Blob([output], { type: "audio/wav" });
}

// Generate every small audio part
async function generateAudio() {
  if (!savedStory) {
    alert("पहले कहानी तैयार करें।");
    return;
  }

  makeAudio.disabled = true;
  makeAudio.textContent = "आवाज़ तैयार हो रही है...";
  storyAudio.style.display = "none";
  downloadAudio.style.display = "none";

  releaseAudio();

  try {
    audioStatus.textContent = "कहानी के संवाद पढ़े जा रहे हैं...";

    const turns = extractVoiceLines(savedStory);
    const parts = makeAudioParts(turns);
    const clips = [];

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];

      audioStatus.textContent =
        "ऑडियो बनाया जा रहा है: " +
        (i + 1) + " / " + parts.length;

      const response = await fetch(
        "/.netlify/functions/tts-audio",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(part)
        }
      );

      const responseText = await response.text();
      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          "ऑडियो सर्वर ने सही जवाब नहीं दिया। हिस्सा " +
          (i + 1)
        );
      }

      if (!response.ok || !data.audioBase64) {
        throw new Error(
          data.error || "ऑडियो नहीं बना। हिस्सा " + (i + 1)
        );
      }

      const bytes = base64ToBytes(data.audioBase64);
      clips.push(extractWavData(bytes));
    }

    audioStatus.textContent =
      "सभी आवाज़ें जुड़ रही हैं...";

    const finalBlob = combineWav(clips);
    audioUrl = URL.createObjectURL(finalBlob);

    storyAudio.src = audioUrl;
    storyAudio.style.display = "block";

    downloadAudio.href = audioUrl;
    downloadAudio.download = "jadui-kahani-sansar.wav";
    downloadAudio.style.display = "inline-block";

    audioStatus.textContent =
      "✅ पूरी कहानी की आवाज़ तैयार है!";

    completedTasks.add("voice");
    updateProgress();
    statusText.textContent = "✅ ऑडियो तैयार है!";

  } catch (error) {
    audioStatus.textContent = "त्रुटि: " + error.message;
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
