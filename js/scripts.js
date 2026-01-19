// ================== CONFIG ==================
const API_URL = "https://script.google.com/macros/s/AKfycbxkOUC4Aj8RnLji_qAOrRnxrTKA0Ywb7r3eix6SY0TS7kKgnKYLAOhu9bpO07tMBFwI/exec"; // Ej: https://script.google.com/macros/s/XXXXX/exec

// ================== HEADER ==================
const header = document.querySelector("header");

const seccionTitulo = document.createElement("section");
seccionTitulo.classList = "titulo";
header.appendChild(seccionTitulo);

const h1 = document.createElement("h1");
h1.innerText = "Cronómetro";
seccionTitulo.appendChild(h1);

// ================== MAIN ==================
const main = document.querySelector("main");

// ------- Sección CRONÓMETRO -------
const secTimer = document.createElement("section");
secTimer.className = "cardbox";
main.appendChild(secTimer);

const h2Timer = document.createElement("h2");
h2Timer.innerText = "Control";
secTimer.appendChild(h2Timer);

const timerDisplay = document.createElement("div");
timerDisplay.className = "timer-display";
secTimer.appendChild(timerDisplay);

const left = document.createElement("div");
timerDisplay.appendChild(left);

const pTime = document.createElement("div");
pTime.className = "timer-time";
pTime.id = "timer";
pTime.innerText = "00:00:00.0";
left.appendChild(pTime);

const pMeta = document.createElement("div");
pMeta.className = "timer-meta";
pMeta.id = "meta";
pMeta.innerText = "Listo para iniciar";
left.appendChild(pMeta);

const actions = document.createElement("div");
actions.className = "timer-actions";
timerDisplay.appendChild(actions);

const btnStart = document.createElement("button");
btnStart.className = "btn-start";
btnStart.innerText = "Iniciar";
actions.appendChild(btnStart);

const btnStop = document.createElement("button");
btnStop.className = "btn-stop";
btnStop.innerText = "Frenar y guardar";
btnStop.disabled = true;
actions.appendChild(btnStop);

const btnReset = document.createElement("button");
btnReset.className = "btn-reset";
btnReset.innerText = "Reset";
actions.appendChild(btnReset);

// ------- Nota -------
const secNota = document.createElement("section");
secNota.className = "cardbox rowform";
main.appendChild(secNota);

const h2Nota = document.createElement("h2");
h2Nota.innerText = "Detalle (opcional)";
secNota.appendChild(h2Nota);

const labelNota = document.createElement("label");
labelNota.htmlFor = "nota";
labelNota.innerText = "Nota / concepto:";
secNota.appendChild(labelNota);

const inputNota = document.createElement("input");
inputNota.id = "nota";
inputNota.type = "text";
inputNota.placeholder = "Ej: Laburo, estudio, gym, etc.";
secNota.appendChild(inputNota);

// ------- Historial -------
const secHist = document.createElement("section");
secHist.className = "cardbox";
main.appendChild(secHist);

const h2Hist = document.createElement("h2");
h2Hist.innerText = "Historial (últimos 30)";
secHist.appendChild(h2Hist);

const list = document.createElement("div");
list.className = "lista";
secHist.appendChild(list);

// ================== LÓGICA TIMER ==================
let running = false;
let startMs = 0;
let rafId = null;
let sesionId = null;

function pad2(n) { return String(n).padStart(2, "0"); }

function formatTimer(ms) {
  ms = Math.max(0, ms);
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const dec = Math.floor((ms % 1000) / 100); // 0-9
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${dec}`;
}

function formatDateAR(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleString("es-AR", {
    year: "2-digit", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
}

function tick() {
  if (!running) return;
  const now = Date.now();
  pTime.innerText = formatTimer(now - startMs);
  rafId = requestAnimationFrame(tick);
}

function setUIState() {
  btnStart.disabled = running;
  btnStop.disabled = !running;
  btnReset.disabled = running;
}

// ================== API ==================
async function apiList() {
  const resp = await fetch(API_URL + "?modo=list&limit=30");
  return await resp.json();
}

async function apiAdd({ inicioISO, finISO, nota, sesionId }) {
  const url =
    API_URL +
    "?modo=add" +
    "&inicio=" + encodeURIComponent(inicioISO) +
    "&fin=" + encodeURIComponent(finISO) +
    "&nota=" + encodeURIComponent(nota || "") +
    "&sesionId=" + encodeURIComponent(sesionId || "");

  const resp = await fetch(url);
  return await resp.json();
}

// ================== RENDER HISTORIAL ==================
function renderHist(items) {
  list.innerHTML = "";

  if (!items || items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "smallmuted";
    empty.innerText = "Todavía no hay registros.";
    list.appendChild(empty);
    return;
  }

  items.forEach((it) => {
    const card = document.createElement("article");
    card.className = "item";
    list.appendChild(card);

    const top = document.createElement("div");
    top.className = "item-top";
    card.appendChild(top);

    const title = document.createElement("h3");
    title.innerText = it.duracionHHMMSS || "00:00:00";
    top.appendChild(title);

    const pill = document.createElement("span");
    pill.className = "badge-pill";
    pill.innerText = "Guardado";
    top.appendChild(pill);

    const bottom = document.createElement("div");
    bottom.className = "item-bottom";
    card.appendChild(bottom);

    const left = document.createElement("div");
    left.className = "smallmuted";
    left.innerText =
      `Inicio: ${formatDateAR(it.inicio)} · Fin: ${formatDateAR(it.fin)}`;
    bottom.appendChild(left);

    const right = document.createElement("div");
    right.className = "smallmuted";
    const nota = (it.nota || "").trim();
    right.innerText = nota ? `Nota: ${nota}` : "Nota: -";
    bottom.appendChild(right);
  });
}

async function refreshHist() {
  try {
    const data = await apiList();
    if (data && data.ok) renderHist(data.items);
  } catch (e) {
    console.error("Error list", e);
  }
}

// ================== EVENTOS ==================
btnStart.addEventListener("click", () => {
  running = true;
  startMs = Date.now();
  sesionId = crypto?.randomUUID ? crypto.randomUUID() : String(Date.now());
  pMeta.innerText = "Corriendo...";
  setUIState();
  tick();
});

btnStop.addEventListener("click", async () => {
  if (!running) return;

  running = false;
  if (rafId) cancelAnimationFrame(rafId);

  const finMs = Date.now();
  const inicioISO = new Date(startMs).toISOString();
  const finISO = new Date(finMs).toISOString();
  const nota = inputNota.value || "";

  pMeta.innerText = "Guardando...";
  setUIState();

  try {
    const res = await apiAdd({ inicioISO, finISO, nota, sesionId });
    if (!res.ok) {
      pMeta.innerText = "Error al guardar: " + (res.error || "desconocido");
    } else {
      pMeta.innerText = `Guardado · Duración: ${res.duracionHHMMSS}`;
      // Reset visual a 00:00:00.0, pero mantengo la nota por si querés repetir
      pTime.innerText = "00:00:00.0";
      await refreshHist();
    }
  } catch (e) {
    console.error(e);
    pMeta.innerText = "Error al guardar (ver consola)";
  }
});

btnReset.addEventListener("click", () => {
  if (running) return;
  pTime.innerText = "00:00:00.0";
  pMeta.innerText = "Listo para iniciar";
  inputNota.value = "";
});

// Cargar historial al iniciar
window.addEventListener("load", refreshHist);
