const frame = document.getElementById("pdf");
const message = document.getElementById("message");
let song = null;
let generation = 0;
let displayed = null;

function showMessage(text) {
  frame.hidden = true;
  frame.removeAttribute("src");
  displayed = null;
  message.textContent = text;
  message.hidden = false;
}

async function refresh(force = false) {
  const request = ++generation;
  if (!song) return showMessage("Kein Song ausgewählt.");
  try {
    const response = await fetch(`/api/song-pdf?song=${encodeURIComponent(song)}`, { cache: "no-store" });
    const data = await response.json();
    if (request !== generation) return;
    if (!response.ok) throw new Error(data.error);
    if (!data.url) return showMessage(`Keine PDF-Zuordnung für „${song}“.\nJSON-Datei: ${data.mappingPath}`);
    if (force || displayed !== data.url) {
      frame.src = data.url;
      displayed = data.url;
    }
    frame.hidden = false;
    message.hidden = true;
  } catch (err) {
    if (request === generation) showMessage(err.message);
  }
}

function connect() {
  const ws = new WebSocket(`ws://${location.host}`);
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.type !== "hello" && msg.type !== "pdfSong") return;
    const next = msg.type === "pdfSong" ? msg.song : (msg.pdfSong ?? msg.snapshot?.current?.name ?? null);
    if (next !== song) {
      song = next;
      document.getElementById("song").textContent = song || "SetPilot — PDF";
      showMessage("PDF wird geladen …");
    }
    refresh();
  };
  ws.onclose = () => {
    ++generation;
    showMessage("Verbindung unterbrochen. Verbinde erneut …");
    setTimeout(connect, 1000);
  };
}
document.getElementById("reload").onclick = () => refresh(true);
setInterval(() => refresh(), 2000);
connect();
