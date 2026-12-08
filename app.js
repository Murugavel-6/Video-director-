const motion = document.getElementById("motion");
const motionValue = document.getElementById("motionValue");
motion.addEventListener("input", () => motionValue.textContent = `${motion.value}%`);

document.querySelectorAll(".control-grid").forEach(grid => {
  grid.addEventListener("click", event => {
    const card = event.target.closest(".control-card");
    if (!card) return;
    grid.querySelectorAll(".control-card").forEach(item => item.classList.remove("selected"));
    card.classList.add("selected");
  });
});

document.querySelectorAll(".toggle").forEach(toggle => {
  toggle.addEventListener("click", () => toggle.classList.toggle("on"));
});

const storyboard = document.getElementById("storyboard");
function refreshCount() {
  document.getElementById("sceneCount").textContent = `(${storyboard.children.length} scenes)`;
}

document.getElementById("addScene").addEventListener("click", () => {
  const count = storyboard.children.length + 1;
  const scene = document.createElement("article");
  scene.className = "scene";
  scene.draggable = true;
  scene.innerHTML = `<div class="scene-preview three"><span class="scene-duration">0:08</span></div><div class="scene-info"><strong>${String(count).padStart(2, "0")} · New scene</strong><span>Custom</span></div>`;
  storyboard.appendChild(scene);
  refreshCount();
});

let draggedScene = null;
storyboard.addEventListener("dragstart", event => {
  draggedScene = event.target.closest(".scene");
});

storyboard.addEventListener("dragover", event => event.preventDefault());

storyboard.addEventListener("drop", event => {
  event.preventDefault();
  const target = event.target.closest(".scene");
  if (draggedScene && target && draggedScene !== target) {
    const targetRect = target.getBoundingClientRect();
    const insertAfter = event.clientX > targetRect.left + targetRect.width / 2;
    storyboard.insertBefore(draggedScene, insertAfter ? target.nextSibling : target);
  }
  draggedScene = null;
});

const imageInput = document.getElementById("imageInput");
const musicInput = document.getElementById("musicInput");
const assetsRow = document.getElementById("assetsRow");
let uploadedMusic = null;
let uploadedMusicUrl = null;

document.getElementById("imageButton").addEventListener("click", () => imageInput.click());
document.getElementById("musicButton").addEventListener("click", () => musicInput.click());

document.getElementById("scriptButton").addEventListener("click", () => {
  document.getElementById("scriptEditor").scrollIntoView({ behavior: "smooth" });
});

function clearEmptyAssets() {
  const empty = assetsRow.querySelector(".empty-assets");
  if (empty) empty.remove();
}

imageInput.addEventListener("change", () => {
  clearEmptyAssets();
  [...imageInput.files].forEach((file, index) => {
    const url = URL.createObjectURL(file);
    const chip = document.createElement("div");
    chip.className = "asset-chip";
    chip.innerHTML = `<img src="${url}" alt="${file.name}"><span>${file.name}</span>`;
    chip.addEventListener("click", () => {
      const scenes = [...storyboard.querySelectorAll(".scene-preview")];
      const scene = scenes[index % scenes.length];
      scene.style.backgroundImage = `url("${url}")`;
      scene.classList.add("uploaded");
    });
    assetsRow.appendChild(chip);
  });
});

musicInput.addEventListener("change", () => {
  clearEmptyAssets();
  uploadedMusic = musicInput.files[0];
  if (!uploadedMusic) return;
  if (uploadedMusicUrl) URL.revokeObjectURL(uploadedMusicUrl);
  uploadedMusicUrl = URL.createObjectURL(uploadedMusic);

  const chip = document.createElement("div");
  chip.className = "asset-chip";
  chip.innerHTML = `<span>♫ &nbsp;${uploadedMusic.name}</span>`;
  assetsRow.appendChild(chip);

  const audio = new Audio(uploadedMusicUrl);
  audio.volume = Number(document.getElementById("musicVolume").value) / 100;
  window.projectMusic = audio;
});

document.getElementById("musicVolume").addEventListener("input", event => {
  const value = event.target.value;
  document.getElementById("muteMusic").textContent = `♫ Music: ${value}%`;
  if (window.projectMusic) window.projectMusic.volume = value / 100;
});

const tamilVoiceSelect = document.getElementById("tamilVoice");
const voiceHelp = document.getElementById("voiceHelp");
const voiceSpeed = document.getElementById("voiceSpeed");

function loadTamilVoices() {
  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  tamilVoiceSelect.innerHTML = "";
  const tamilVoices = voices.filter(voice => voice.lang.toLowerCase().startsWith("ta"));

  if (!tamilVoices.length) {
    tamilVoiceSelect.add(new Option("Default Tamil voice", ""));
    voiceHelp.textContent = "No Tamil voice was detected. Install or enable a Tamil voice in your browser or device.";
    return;
  }

  tamilVoices.forEach(voice => {
    tamilVoiceSelect.add(new Option(`${voice.name} (${voice.lang})`, voice.name));
  });
  voiceHelp.textContent = "Choose a Tamil voice and preview your narration.";
}

if ("speechSynthesis" in window) {
  loadTamilVoices();
  window.speechSynthesis.onvoiceschanged = loadTamilVoices;
} else {
  tamilVoiceSelect.innerHTML = "";
  tamilVoiceSelect.add(new Option("Text-to-speech unavailable", ""));
  voiceHelp.textContent = "This browser does not support speech synthesis.";
}

voiceSpeed.addEventListener("input", () => {
  document.getElementById("speedValue").textContent = `${Number(voiceSpeed.value).toFixed(1)}×`;
});

document.getElementById("speakTamil").addEventListener("click", () => {
  const text = document.getElementById("tamilText").value.trim();
  if (!text || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ta-IN";
  utterance.rate = Number(voiceSpeed.value);
  const selectedVoice = window.speechSynthesis.getVoices().find(voice => voice.name === tamilVoiceSelect.value);
  if (selectedVoice) utterance.voice = selectedVoice;
  window.speechSynthesis.speak(utterance);
});

document.getElementById("stopTamil").addEventListener("click", () => {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});

document.getElementById("copyTamil").addEventListener("click", async event => {
  const text = document.getElementById("tamilText").value;
  try {
    await navigator.clipboard.writeText(text);
    event.currentTarget.textContent = "Copied";
    setTimeout(() => event.currentTarget.textContent = "Copy script", 1200);
  } catch {
    alert("Could not access the clipboard.");
  }
});

document.getElementById("collapseScript").addEventListener("click", event => {
  const editor = document.getElementById("scriptEditor");
  editor.classList.toggle("collapsed");
  event.currentTarget.textContent = editor.classList.contains("collapsed") ? "Expand" : "Collapse";
});

const player = document.getElementById("player");
const playButton = document.getElementById("playButton");
const progress = document.getElementById("progress");
const elapsed = document.getElementById("elapsed");
let previewTimer = null;
let previewSeconds = 0;

function formatTime(seconds) {
  return `0:${String(seconds).padStart(2, "0")}`;
}

playButton.addEventListener("click", () => {
  if (player.classList.contains("playing")) {
    clearInterval(previewTimer);
    player.classList.remove("playing");
    playButton.textContent = "▶";
    if (window.projectMusic) window.projectMusic.pause();
    return;
  }

  player.classList.add("playing");
  playButton.textContent = "Ⅱ";
  if (window.projectMusic) window.projectMusic.play().catch(() => {});

  previewTimer = setInterval(() => {
    previewSeconds = previewSeconds >= 30 ? 0 : previewSeconds + 1;
    elapsed.textContent = formatTime(previewSeconds);
    progress.style.width = `${previewSeconds / 30 * 100}%`;
    if (previewSeconds === 30) {
      clearInterval(previewTimer);
      player.classList.remove("playing");
      playButton.textContent = "▶";
      if (window.projectMusic) window.projectMusic.pause();
    }
  }, 1000);
});

document.getElementById("muteMusic").addEventListener("click", event => {
  const audio = window.projectMusic;
  if (!audio) {
    alert("Upload a music file first.");
    return;
  }
  audio.muted = !audio.muted;
  event.currentTarget.textContent = audio.muted ? "♫ Music: Muted" : `♫ Music: ${document.getElementById("musicVolume").value}%`;
});

document.getElementById("generate").addEventListener("click", event => {
  const button = event.currentTarget;
  button.textContent = "Generating...";
  button.disabled = true;
  setTimeout(() => {
    button.textContent = "Generate video";
    button.disabled = false;
    alert("Demo generation complete. Connect an AI API to generate real video.");
  }, 1400);
});

document.getElementById("exportButton").addEventListener("click", () => {
  const data = {
    title: document.getElementById("projectTitle").textContent,
    prompt: document.getElementById("prompt").value,
    tamilScript: document.getElementById("tamilText").value,
    sceneScript: document.getElementById("sceneScript").value,
    sceneCount: storyboard.children.length
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "lumen-project.json";
  link.click();
  URL.revokeObjectURL(link.href);
});

document.getElementById("newProject").addEventListener("click", () => {
  if (!confirm("Create a new project? Unsaved changes will be cleared.")) return;
  document.getElementById("projectTitle").textContent = "Untitled project";
  document.getElementById("prompt").value = "";
  document.getElementById("tamilText").value = "";
  document.getElementById("sceneScript").value = "";
});

refreshCount();
