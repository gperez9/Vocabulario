const STORAGE_KEY = "vocabulario.entries.v1";

const starterEntries = [
  ["casa", "house"],
  ["perro", "dog"],
  ["gato", "cat"],
  ["libro", "book"],
  ["mesa", "table"],
  ["silla", "chair"],
  ["agua", "water"],
  ["comida", "food"],
  ["escuela", "school"],
  ["trabajo", "work"],
  ["amigo", "friend"],
  ["familia", "family"],
  ["ciudad", "city"],
  ["calle", "street"],
  ["tiempo", "time"],
  ["dinero", "money"],
  ["mañana", "morning"],
  ["noche", "night"],
  ["feliz", "happy"],
  ["rápido", "fast"]
].map(([spanish, english]) => ({ id: createId(), spanish, english }));

const state = {
  entries: loadEntries(),
  editingId: null,
  currentQuiz: [],
  lastResults: []
};

const elements = {
  tabs: document.querySelectorAll(".tab"),
  views: document.querySelectorAll(".view"),
  entryForm: document.querySelector("#entry-form"),
  spanishInput: document.querySelector("#spanish-input"),
  englishInput: document.querySelector("#english-input"),
  saveEntry: document.querySelector("#save-entry"),
  cancelEdit: document.querySelector("#cancel-edit"),
  searchInput: document.querySelector("#search-input"),
  entryCount: document.querySelector("#entry-count"),
  vocabularyTable: document.querySelector("#vocabulary-table"),
  emptyVocabulary: document.querySelector("#empty-vocabulary"),
  startGame: document.querySelector("#start-game"),
  gameSetup: document.querySelector("#game-setup"),
  gameStatus: document.querySelector("#game-status"),
  notEnoughWarning: document.querySelector("#not-enough-warning"),
  quizForm: document.querySelector("#quiz-form"),
  quizList: document.querySelector("#quiz-list"),
  result: document.querySelector("#result"),
  scoreText: document.querySelector("#score-text"),
  scoreDetail: document.querySelector("#score-detail"),
  reviewAnswers: document.querySelector("#review-answers"),
  answers: document.querySelector("#answers")
};

elements.tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchView(tab.dataset.view));
});

elements.entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const spanish = elements.spanishInput.value.trim();
  const english = elements.englishInput.value.trim();

  if (!spanish || !english) return;

  if (state.editingId) {
    state.entries = state.entries.map((entry) =>
      entry.id === state.editingId ? { ...entry, spanish, english } : entry
    );
  } else {
    state.entries.push({ id: createId(), spanish, english });
  }

  saveEntries();
  resetForm();
  renderAll();
});

elements.cancelEdit.addEventListener("click", resetForm);
elements.searchInput.addEventListener("input", renderVocabulary);
elements.startGame.addEventListener("click", startGame);
elements.quizForm.addEventListener("submit", finishGame);
elements.reviewAnswers.addEventListener("click", () => {
  elements.answers.classList.toggle("hidden");
});

renderAll();

function loadEntries() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return starterEntries;

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.map((entry) => ({ ...entry, id: entry.id || createId() }))
      : starterEntries;
  } catch {
    return starterEntries;
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
}

function switchView(viewName) {
  elements.tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === viewName);
  });
  elements.views.forEach((view) => {
    view.classList.toggle("active", view.id === `${viewName}-view`);
  });
}

function renderAll() {
  renderVocabulary();
  renderGameAvailability();
}

function renderVocabulary() {
  const query = normalize(elements.searchInput.value);
  const filteredEntries = state.entries.filter((entry) => {
    return normalize(entry.spanish).includes(query) || normalize(entry.english).includes(query);
  });

  elements.entryCount.textContent = `${state.entries.length} ${state.entries.length === 1 ? "entrada guardada" : "entradas guardadas"}`;
  elements.vocabularyTable.innerHTML = "";

  filteredEntries.forEach((entry) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(entry.spanish)}</td>
      <td>${escapeHtml(entry.english)}</td>
      <td>
        <div class="row-actions">
          <button class="secondary" type="button" data-action="edit" data-id="${entry.id}">Editar</button>
          <button class="danger" type="button" data-action="delete" data-id="${entry.id}">Borrar</button>
        </div>
      </td>
    `;
    elements.vocabularyTable.append(row);
  });

  elements.emptyVocabulary.classList.toggle("hidden", filteredEntries.length > 0);
  bindRowActions();
}

function bindRowActions() {
  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const entry = state.entries.find((item) => item.id === button.dataset.id);
      if (!entry) return;

      if (button.dataset.action === "edit") {
        editEntry(entry);
      } else {
        deleteEntry(entry.id);
      }
    });
  });
}

function editEntry(entry) {
  state.editingId = entry.id;
  elements.spanishInput.value = entry.spanish;
  elements.englishInput.value = entry.english;
  elements.saveEntry.textContent = "Guardar";
  elements.cancelEdit.classList.remove("hidden");
  elements.spanishInput.focus();
}

function deleteEntry(id) {
  state.entries = state.entries.filter((entry) => entry.id !== id);
  if (state.editingId === id) resetForm();
  saveEntries();
  renderAll();
}

function resetForm() {
  state.editingId = null;
  elements.entryForm.reset();
  elements.saveEntry.textContent = "Añadir";
  elements.cancelEdit.classList.add("hidden");
}

function renderGameAvailability() {
  const canPlay = state.entries.length >= 20;
  elements.startGame.disabled = !canPlay;
  elements.notEnoughWarning.classList.toggle("hidden", canPlay);
  elements.gameStatus.textContent = canPlay
    ? "Prepara una partida de 20 entradas."
    : `Hay ${state.entries.length} de 20 entradas necesarias.`;
}

function startGame() {
  if (state.entries.length < 20) return;

  state.currentQuiz = shuffle([...state.entries]).slice(0, 20);
  state.lastResults = [];
  elements.quizList.innerHTML = "";

  state.currentQuiz.forEach((entry, index) => {
    const item = document.createElement("li");
    item.className = "quiz-item";
    item.innerHTML = `
      <span class="question-number">${index + 1}</span>
      <span class="spanish-term">${escapeHtml(entry.spanish)}</span>
      <label>
        Traducción
        <input type="text" name="answer-${index}" autocomplete="off" required>
      </label>
    `;
    elements.quizList.append(item);
  });

  elements.gameSetup.classList.add("hidden");
  elements.result.classList.add("hidden");
  elements.answers.classList.add("hidden");
  elements.answers.innerHTML = "";
  elements.quizForm.classList.remove("hidden");
  elements.gameStatus.textContent = "Responde las 20 traducciones.";
  elements.quizList.querySelector("input").focus();
}

function finishGame(event) {
  event.preventDefault();
  const formData = new FormData(elements.quizForm);
  let correct = 0;

  state.lastResults = state.currentQuiz.map((entry, index) => {
    const given = String(formData.get(`answer-${index}`) || "").trim();
    const isCorrect = normalize(given) === normalize(entry.english);
    if (isCorrect) correct += 1;
    return { ...entry, given, isCorrect };
  });

  const score = correct / 2;
  elements.scoreText.textContent = `Nota: ${formatScore(score)} / 10`;
  elements.scoreDetail.textContent = `${correct} aciertos de 20.`;
  elements.quizForm.classList.add("hidden");
  elements.result.classList.remove("hidden");
  elements.gameStatus.textContent = "Partida terminada.";
  renderAnswers();
}

function renderAnswers() {
  elements.answers.innerHTML = "";
  state.lastResults.forEach((result) => {
    const row = document.createElement("div");
    row.className = "answer-row";
    row.innerHTML = `
      <div><strong>${escapeHtml(result.spanish)}</strong></div>
      <div>Tu respuesta: <span class="${result.isCorrect ? "correct" : "incorrect"}">${escapeHtml(result.given || "Sin respuesta")}</span></div>
      <div>Correcta: <span class="correct">${escapeHtml(result.english)}</span></div>
    `;
    elements.answers.append(row);
  });
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
  }
  return items;
}

function normalize(value) {
  return value
    .trim()
    .toLocaleLowerCase("en")
    .replace(/\s+/g, " ");
}

function formatScore(score) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createId() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();

  if (cryptoApi?.getRandomValues) {
    const values = cryptoApi.getRandomValues(new Uint32Array(2));
    return `${Date.now().toString(36)}-${values[0].toString(36)}-${values[1].toString(36)}`;
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
