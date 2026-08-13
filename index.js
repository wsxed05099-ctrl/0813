const STORAGE_KEY = "moodRecords";

const MOODS = {
  행복: {
    emoji: "😊",
    color: "#e8a45c",
    light: "#fff3e0",
    phrases: [
      "오늘 하루가 반짝였네요 ✨",
      "기분 좋은 순간들이 가득했어요 🌞",
      "행복한 하루를 보내셨군요 💛",
    ],
  },
  좋음: {
    emoji: "🙂",
    color: "#8fae6e",
    light: "#eef4e3",
    phrases: [
      "편안하고 좋은 하루였어요 🌿",
      "잔잔하게 좋은 하루네요 😊",
      "무난하고 괜찮은 하루였어요 🍃",
    ],
  },
  보통: {
    emoji: "😐",
    color: "#a89b8a",
    light: "#f0ebe2",
    phrases: [
      "평범하고 잔잔한 하루였어요 ☁️",
      "특별할 것 없는 무난한 하루였네요",
      "그럭저럭 흘러간 하루였어요",
    ],
  },
  우울: {
    emoji: "😔",
    color: "#7c93b5",
    light: "#e6ecf5",
    phrases: [
      "마음이 조금 가라앉는 하루였네요 🌧️",
      "기분이 축 처지는 하루였어요",
      "조금 우울했던 하루, 잘 견뎌냈어요",
    ],
  },
  힘듦: {
    emoji: "😣",
    color: "#b97b8f",
    light: "#f5e5ec",
    phrases: [
      "많이 힘든 하루였어요, 고생 많았어요 💛",
      "지치고 버거운 하루였네요, 잘 버텼어요",
      "쉽지 않은 하루를 보내셨군요",
    ],
  },
};

const MOOD_ORDER = ["행복", "좋음", "보통", "우울", "힘듦"];

const QUESTIONS = [
  "오늘 가장 좋았던 순간은?",
  "오늘 나를 웃게 한 것은?",
  "오늘 가장 기억에 남는 일은?",
  "오늘의 나에게 해주고 싶은 말은?",
  "내일의 나에게 하고 싶은 말은?",
];

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// ---------- Elements ----------
const tabsEl = document.getElementById("tabs");
const viewEls = {
  today: document.getElementById("view-today"),
  records: document.getElementById("view-records"),
  stats: document.getElementById("view-stats"),
  calendar: document.getElementById("view-calendar"),
};

const todayDateEl = document.getElementById("today-date");
const todayQuestionEl = document.getElementById("today-question");
const moodButtonsEl = document.getElementById("mood-buttons");
const moodPhraseEl = document.getElementById("mood-phrase");
const memoEl = document.getElementById("memo");
const commentEl = document.getElementById("comment");
const selfMessageEl = document.getElementById("self-message");
const satisfactionEl = document.getElementById("satisfaction");
const satisfactionLabelEl = document.getElementById("satisfaction-label");
const saveBtn = document.getElementById("save-btn");

const recordsListEl = document.getElementById("records-list");

const statsSummaryEl = document.getElementById("stats-summary");
const statsBarsEl = document.getElementById("stats-bars");
const weekTrendEl = document.getElementById("week-trend");

const calMonthLabelEl = document.getElementById("cal-month-label");
const calGridEl = document.getElementById("calendar-grid");
const calPrevBtn = document.getElementById("cal-prev");
const calNextBtn = document.getElementById("cal-next");

const modalOverlayEl = document.getElementById("modal-overlay");
const modalBodyEl = document.getElementById("modal-body");
const modalCloseBtn = document.getElementById("modal-close");

const toastEl = document.getElementById("toast");

// ---------- State ----------
let selectedMood = null;
let selectedSatisfaction = null;
let calendarCursor = new Date();

// ---------- Utils ----------
function pad(n) {
  return String(n).padStart(2, "0");
}

function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toKoreanDate(d) {
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function getTodayQuestion() {
  const key = toISODate(new Date());
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return QUESTIONS[hash % QUESTIONS.length];
}

// ---------- Storage ----------
function loadRecords() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  const records = JSON.parse(raw);
  let migrated = false;

  records.forEach((r) => {
    if (!r.dateISO) {
      r.dateISO = toISODate(new Date(r.id));
      migrated = true;
    }
    if (!r.dateDisplay) {
      r.dateDisplay = toKoreanDate(new Date(r.id));
      migrated = true;
    }
    if (r.satisfaction === undefined) {
      r.satisfaction = null;
      migrated = true;
    }
    if (r.selfMessage === undefined) {
      r.selfMessage = "";
      migrated = true;
    }
  });

  if (migrated) saveRecords(records);
  return records;
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function deleteRecord(id) {
  const records = loadRecords().filter((r) => r.id !== id);
  saveRecords(records);
}

function getRecordsForDate(dateISO) {
  return loadRecords().filter((r) => r.dateISO === dateISO);
}

// ---------- Toast ----------
let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

// ---------- Navigation ----------
function switchView(viewName) {
  Object.entries(viewEls).forEach(([name, el]) => {
    el.classList.toggle("active", name === viewName);
  });
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  if (viewName === "records") renderRecordsView();
  if (viewName === "stats") renderStatsView();
  if (viewName === "calendar") renderCalendarView();
}

tabsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  switchView(btn.dataset.view);
});

// ---------- Today view ----------
function selectMood(button) {
  document
    .querySelectorAll(".mood-btn")
    .forEach((btn) => btn.classList.remove("selected"));
  button.classList.add("selected");
  selectedMood = button.dataset.mood;
  moodPhraseEl.textContent = pickRandom(MOODS[selectedMood].phrases);
}

moodButtonsEl.addEventListener("click", (e) => {
  const button = e.target.closest(".mood-btn");
  if (!button) return;
  selectMood(button);
});

satisfactionEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".star-btn");
  if (!btn) return;
  selectedSatisfaction = Number(btn.dataset.score);
  document.querySelectorAll(".star-btn").forEach((star) => {
    star.classList.toggle(
      "filled",
      Number(star.dataset.score) <= selectedSatisfaction,
    );
  });
  satisfactionLabelEl.textContent = `${selectedSatisfaction} / 5`;
});

function resetTodayForm() {
  memoEl.value = "";
  commentEl.value = "";
  selfMessageEl.value = "";
  document
    .querySelectorAll(".mood-btn")
    .forEach((btn) => btn.classList.remove("selected"));
  document
    .querySelectorAll(".star-btn")
    .forEach((star) => star.classList.remove("filled"));
  selectedMood = null;
  selectedSatisfaction = null;
  moodPhraseEl.textContent = "";
  satisfactionLabelEl.textContent = "만족도를 선택해주세요";
}

saveBtn.addEventListener("click", () => {
  if (!selectedMood) {
    showToast("오늘의 기분을 선택해주세요!");
    return;
  }

  const now = new Date();
  const record = {
    id: now.getTime(),
    dateISO: toISODate(now),
    dateDisplay: toKoreanDate(now),
    mood: selectedMood,
    emoji: MOODS[selectedMood].emoji,
    memo: memoEl.value.trim(),
    comment: commentEl.value.trim(),
    selfMessage: selfMessageEl.value.trim(),
    satisfaction: selectedSatisfaction,
  };

  const records = loadRecords();
  records.push(record);
  saveRecords(records);

  resetTodayForm();
  showToast("오늘의 기록이 저장되었어요 🌿");
});

// ---------- Records view ----------
function renderRecordsView() {
  const records = loadRecords()
    .slice()
    .sort((a, b) => b.id - a.id);

  if (records.length === 0) {
    recordsListEl.innerHTML = `<p class="empty-message">아직 기록이 없어요. 오늘의 기분을 남겨보세요!</p>`;
    return;
  }

  recordsListEl.innerHTML = records
    .map(
      (r) => `
    <div class="record-card" style="border-left-color:${MOODS[r.mood].color}" data-id="${r.id}">
      <button class="delete-btn" data-id="${r.id}">✕</button>
      <div class="record-top">
        <span class="record-emoji">${r.emoji}</span>
        <span class="record-mood">${r.mood}</span>
        <span class="record-date">${r.dateDisplay}</span>
      </div>
      ${r.comment ? `<p class="record-comment">"${escapeHtml(r.comment)}"</p>` : ""}
    </div>
  `,
    )
    .join("");
}

recordsListEl.addEventListener("click", (e) => {
  const deleteBtn = e.target.closest(".delete-btn");
  if (deleteBtn) {
    deleteRecord(Number(deleteBtn.dataset.id));
    renderRecordsView();
    return;
  }

  const card = e.target.closest(".record-card");
  if (card) {
    const record = loadRecords().find((r) => r.id === Number(card.dataset.id));
    if (record) openRecordModal(record);
  }
});

// ---------- Stats view ----------
function renderStatsView() {
  const records = loadRecords();
  const total = records.length;

  const counts = {};
  MOOD_ORDER.forEach((m) => (counts[m] = 0));
  records.forEach((r) => {
    if (counts[r.mood] !== undefined) counts[r.mood]++;
  });

  if (total === 0) {
    statsSummaryEl.innerHTML = `<p class="empty-message">아직 통계를 낼 기록이 없어요.</p>`;
    statsBarsEl.innerHTML = "";
  } else {
    let topMood = MOOD_ORDER[0];
    MOOD_ORDER.forEach((m) => {
      if (counts[m] > counts[topMood]) topMood = m;
    });

    statsSummaryEl.innerHTML = `
      <p class="stats-top-mood">가장 많이 느낀 감정은<br /><strong>${MOODS[topMood].emoji} ${topMood}</strong>이에요</p>
      <p class="stats-count">총 ${total}개의 기록</p>
    `;

    statsBarsEl.innerHTML = MOOD_ORDER.map((m) => {
      const count = counts[m];
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return `
        <div class="stats-bar-row">
          <span class="stats-bar-label">${MOODS[m].emoji} ${m}</span>
          <div class="stats-bar-track">
            <div class="stats-bar-fill" style="width:${pct}%; background:${MOODS[m].color}"></div>
          </div>
          <span class="stats-bar-value">${count}회 (${pct}%)</span>
        </div>
      `;
    }).join("");
  }

  // Last 7 days trend
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }

  weekTrendEl.innerHTML = days
    .map((d) => {
      const dateISO = toISODate(d);
      const dayRecords = records.filter((r) => r.dateISO === dateISO);
      const latest = dayRecords[dayRecords.length - 1];
      const bg = latest ? MOODS[latest.mood].light : "#f5ede3";
      const emoji = latest ? latest.emoji : "";
      return `
        <div class="week-trend-day">
          <div class="week-trend-emoji" style="background:${bg}">${emoji}</div>
          <span class="week-trend-label">${d.getMonth() + 1}/${d.getDate()}</span>
        </div>
      `;
    })
    .join("");
}

// ---------- Calendar view ----------
function renderCalendarView() {
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();

  calMonthLabelEl.textContent = `${year}년 ${month + 1}월`;

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const records = loadRecords();
  const todayISO = toISODate(new Date());

  let html = "";

  for (let i = 0; i < startOffset; i++) {
    html += `<div class="cal-cell empty"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(year, month, day);
    const dateISO = toISODate(cellDate);
    const dayRecords = records.filter((r) => r.dateISO === dateISO);
    const latest = dayRecords[dayRecords.length - 1];

    const classes = ["cal-cell"];
    if (dateISO === todayISO) classes.push("today");
    if (latest) classes.push("has-record");

    const bg = latest ? MOODS[latest.mood].light : "transparent";

    html += `
      <div class="${classes.join(" ")}" style="background:${bg}" data-date="${dateISO}">
        <span class="cal-day-num">${day}</span>
        ${latest ? `<span class="cal-emoji">${latest.emoji}</span>` : ""}
      </div>
    `;
  }

  calGridEl.innerHTML = html;
}

calPrevBtn.addEventListener("click", () => {
  calendarCursor.setMonth(calendarCursor.getMonth() - 1);
  renderCalendarView();
});

calNextBtn.addEventListener("click", () => {
  calendarCursor.setMonth(calendarCursor.getMonth() + 1);
  renderCalendarView();
});

calGridEl.addEventListener("click", (e) => {
  const cell = e.target.closest(".cal-cell.has-record");
  if (!cell) return;
  openDayModal(cell.dataset.date);
});

// ---------- Modal ----------
function renderRecordDetailHtml(r) {
  return `
    <div class="modal-day-entry">
      <div class="modal-detail-top">
        <span class="modal-emoji">${r.emoji}</span>
        <span class="modal-mood">${r.mood}</span>
        <span class="modal-date">${r.dateDisplay}</span>
      </div>
      ${
        r.memo
          ? `<div class="modal-block"><p class="modal-block-label">오늘 있었던 일</p><p class="modal-block-text">${escapeHtml(r.memo)}</p></div>`
          : ""
      }
      ${
        r.comment
          ? `<div class="modal-block"><p class="modal-block-label">오늘의 한마디</p><p class="modal-block-text">"${escapeHtml(r.comment)}"</p></div>`
          : ""
      }
      ${
        r.selfMessage
          ? `<div class="modal-block"><p class="modal-block-label">나에게 해주고 싶은 말</p><p class="modal-block-text">${escapeHtml(r.selfMessage)}</p></div>`
          : ""
      }
      ${
        r.satisfaction
          ? `<div class="modal-block"><p class="modal-block-label">만족도</p><p class="modal-stars">${"★".repeat(r.satisfaction)}${"☆".repeat(5 - r.satisfaction)}</p></div>`
          : ""
      }
      <button class="modal-delete-btn" data-id="${r.id}">이 기록 삭제하기</button>
    </div>
  `;
}

function openRecordModal(record) {
  modalBodyEl.innerHTML = renderRecordDetailHtml(record);
  modalOverlayEl.classList.add("open");
}

function openDayModal(dateISO) {
  const dayRecords = getRecordsForDate(dateISO);
  if (dayRecords.length === 0) return;
  modalBodyEl.innerHTML = dayRecords.map(renderRecordDetailHtml).join("");
  modalOverlayEl.classList.add("open");
}

function closeModal() {
  modalOverlayEl.classList.remove("open");
  modalBodyEl.innerHTML = "";
}

modalCloseBtn.addEventListener("click", closeModal);

modalOverlayEl.addEventListener("click", (e) => {
  if (e.target === modalOverlayEl) closeModal();
});

modalBodyEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".modal-delete-btn");
  if (!btn) return;
  deleteRecord(Number(btn.dataset.id));
  closeModal();
  renderRecordsView();
  renderStatsView();
  renderCalendarView();
});

// ---------- Init ----------
todayDateEl.textContent = toKoreanDate(new Date());
todayQuestionEl.textContent = getTodayQuestion();
