const LEVELS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const HONORS = ["J", "Q", "K", "A"];
const STORAGE_KEY = "guandan-counter-state-v1";

const levelScreen = document.querySelector("#levelScreen");
const trackerScreen = document.querySelector("#trackerScreen");
const levelGrid = document.querySelector("#levelGrid");
const levelForm = document.querySelector("#levelForm");
const currentLevelLabel = document.querySelector("#currentLevelLabel");
const jokerGrid = document.querySelector("#jokerGrid");
const levelCardsGrid = document.querySelector("#levelCardsGrid");
const honorGrid = document.querySelector("#honorGrid");
const statusStrip = document.querySelector("#statusStrip");
const counterTemplate = document.querySelector("#counterTemplate");
const undoButton = document.querySelector("#undoButton");
const resetButton = document.querySelector("#resetButton");
const changeLevelButton = document.querySelector("#changeLevelButton");
const RESET_CONFIRM_MS = 3000;

let state = {
  level: "6",
  cards: {},
  history: []
};
let resetConfirmTimer = null;
let resetPending = false;

function createInitialCards(level) {
  const cards = {
    bigJoker: {
      id: "bigJoker",
      group: "joker",
      rank: "大王",
      suit: "JOKER",
      total: 2,
      remaining: 2,
      tone: "joker"
    },
    smallJoker: {
      id: "smallJoker",
      group: "joker",
      rank: "小王",
      suit: "joker",
      total: 2,
      remaining: 2,
      tone: "joker"
    },
    levelNormal: {
      id: "levelNormal",
      group: "level",
      rank: level,
      suit: "普通级牌",
      total: 6,
      remaining: 6,
      tone: "level"
    },
    levelHeart: {
      id: "levelHeart",
      group: "level",
      rank: `红桃 ${level}`,
      suit: "逢人配",
      total: 2,
      remaining: 2,
      tone: "heart-level"
    }
  };

  HONORS.forEach((rank) => {
    if (rank === level) return;

    cards[`honor${rank}`] = {
      id: `honor${rank}`,
      group: "honor",
      rank,
      suit: "J - A 大牌",
      total: 8,
      remaining: 8,
      tone: rank === "Q" || rank === "A" ? "red" : ""
    };
  });

  return cards;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !LEVELS.includes(saved.level) || !saved.cards) return null;
    return saved;
  } catch {
    return null;
  }
}

function showTracker() {
  levelScreen.classList.add("hidden");
  trackerScreen.classList.remove("hidden");
}

function showLevelPicker() {
  trackerScreen.classList.add("hidden");
  levelScreen.classList.remove("hidden");
}

function renderLevelOptions() {
  levelGrid.innerHTML = "";

  LEVELS.forEach((level) => {
    const label = document.createElement("label");
    label.className = "level-option";
    label.innerHTML = `
      <input type="radio" name="level" value="${level}" ${level === state.level ? "checked" : ""}>
      <span>${level}</span>
    `;
    levelGrid.append(label);
  });
}

function makeCard(card) {
  const node = counterTemplate.content.firstElementChild.cloneNode(true);
  const hitButton = node.querySelector(".count-hit");
  const restoreButton = node.querySelector(".restore-button");

  node.classList.toggle("empty", card.remaining === 0);
  node.classList.toggle("low", card.remaining > 0 && card.remaining <= 2);
  if (card.tone) node.classList.add(card.tone);

  node.querySelector(".card-rank").textContent = card.rank;
  node.querySelector(".card-suit").textContent = card.suit;
  node.querySelector(".remaining").textContent = card.remaining;
  hitButton.setAttribute("aria-label", `${card.rank}剩余${card.remaining}张，点击减少一张`);
  restoreButton.setAttribute("aria-label", `${card.rank}恢复一张`);

  hitButton.addEventListener("click", () => decrement(card.id));
  restoreButton.addEventListener("click", () => increment(card.id, true));

  return node;
}

function renderCards() {
  const cards = Object.values(state.cards);
  jokerGrid.innerHTML = "";
  levelCardsGrid.innerHTML = "";
  honorGrid.innerHTML = "";

  cards.filter((card) => card.group === "joker").forEach((card) => jokerGrid.append(makeCard(card)));
  cards.filter((card) => card.group === "level").forEach((card) => levelCardsGrid.append(makeCard(card)));
  cards.filter((card) => card.group === "honor").forEach((card) => honorGrid.append(makeCard(card)));
}

function renderStatus() {
  const lowCount = Object.values(state.cards).filter((card) => card.remaining > 0 && card.remaining <= 2).length;
  const emptyCount = Object.values(state.cards).filter((card) => card.remaining === 0).length;
  const totalRemaining = Object.values(state.cards).reduce((sum, card) => sum + card.remaining, 0);

  statusStrip.innerHTML = `
    <div class="status-pill"><span>低余量</span><strong>${lowCount}</strong></div>
    <div class="status-pill"><span>已出完</span><strong>${emptyCount}</strong></div>
    <div class="status-pill"><span>总剩余</span><strong>${totalRemaining}</strong></div>
  `;
}

function render() {
  currentLevelLabel.textContent = state.level;
  renderLevelOptions();
  renderCards();
  renderStatus();
  undoButton.disabled = state.history.length === 0;
}

function clearResetConfirmation() {
  resetPending = false;
  resetButton.textContent = "重置本局";
  resetButton.classList.remove("confirming");
  resetButton.setAttribute("aria-label", "重置本局");

  if (resetConfirmTimer) {
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
  }
}

function startLevel(level) {
  state = {
    level,
    cards: createInitialCards(level),
    history: []
  };
  saveState();
  showTracker();
  render();
}

function decrement(cardId) {
  const card = state.cards[cardId];
  if (!card || card.remaining <= 0) return;

  card.remaining -= 1;
  state.history.push({ cardId, delta: -1 });
  saveState();
  render();
}

function increment(cardId, trackHistory = false) {
  const card = state.cards[cardId];
  if (!card || card.remaining >= card.total) return;

  card.remaining += 1;
  if (trackHistory) {
    state.history.push({ cardId, delta: 1 });
  }
  saveState();
  render();
}

function undo() {
  const last = state.history.pop();
  if (!last) return;

  const card = state.cards[last.cardId];
  if (!card) return;

  card.remaining = Math.max(0, Math.min(card.total, card.remaining - last.delta));
  saveState();
  render();
}

function resetCurrentGame() {
  clearResetConfirmation();
  startLevel(state.level);
}

function requestResetConfirmation() {
  if (resetPending) {
    resetCurrentGame();
    return;
  }

  resetPending = true;
  resetButton.textContent = "确认重置";
  resetButton.classList.add("confirming");
  resetButton.setAttribute("aria-label", "再次点击确认重置本局");
  resetConfirmTimer = setTimeout(clearResetConfirmation, RESET_CONFIRM_MS);
}

levelForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(levelForm);
  startLevel(data.get("level") || "6");
});

undoButton.addEventListener("click", undo);
resetButton.addEventListener("click", requestResetConfirmation);
changeLevelButton.addEventListener("click", () => {
  clearResetConfirmation();
  showLevelPicker();
});

const savedState = loadState();
if (savedState) {
  state = savedState;
  showTracker();
} else {
  state.cards = createInitialCards(state.level);
}

render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      // The app still works without offline caching.
    });
  });
}
