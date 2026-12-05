// Практикум 14: замість JSONPlaceholder — власний локальний сервер (server/server.js), останні 5 записів.
const API_URL = "/api/mood-entries?limit=5";

console.log("script.js підключено");
const moodEntries = [
  {
    date: "2026-01-06",
    mood: 1,
    note: "День був складним і виснажливим",
  },
  {
    date: "2026-01-07",
    mood: 2,
    note: "День був насичений, але продуктивний",
  },
  {
    date: "2026-01-08",
    mood: 3,
    note: "День минув спокійно та без зайвого поспіху",
  },
  {
    date: "2026-01-09",
    mood: 4,
    note: "День подарував багато позитивних емоцій",
  },
  {
    date: "2026-01-10",
    mood: 5,
    note: "День подарував багато позитивних емоцій",
  },
];

// Практикум 11. Модель запису: { id, date, mood (1-5), note }; id призначає IndexedDB (autoIncrement).
const STORAGE_KEY = "moodEntries";
const DB_NAME = "MoodTrackerDB";
const STORE_NAME = "moodEntries";

// Синхронно зберігає копію записів у localStorage (там лише рядки, тому JSON.stringify).
function saveToLocalStorage(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// Читає записи з localStorage; якщо дані пошкоджені, повертає порожній список замість помилки.
function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Пошкоджені дані в localStorage:", error);
    return [];
  }
}

// Відкриває базу версії 1; сховище moodEntries створюється лише в onupgradeneeded.
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Додає запис у транзакції readwrite; put без id створює новий запис, з наявним id — оновлює його.
async function addItem(item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Оновлення — той самий put із тим самим id, тому дубліката не буде.
function updateItem(item) {
  return addItem(item);
}

// Повертає всю історію записів у транзакції readonly.
async function getAllItems() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Видаляє запис за id у транзакції readwrite.
async function deleteItem(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Одноразова міграція: якщо сховище порожнє, переносить записи з localStorage
// (або початкові записи з практикуму 6) і ставить прапорець migrated, щоб не дублювати їх.
async function migrateFromLocalStorage() {
  if (localStorage.getItem("migrated") === "true") {
    return;
  }

  const stored = await getAllItems();
  if (stored.length === 0) {
    const saved = loadFromLocalStorage();
    const source = saved.length > 0 ? saved : moodEntries;
    for (const entry of source) {
      await addItem({ date: entry.date, mood: entry.mood, note: entry.note });
    }
  }

  localStorage.setItem("migrated", "true");
}

const form = document.querySelector("#mood-form");

// Обробляє надсилання форми без перезавантаження: зчитує поля, додає новий запис у масив, перемальовує список і очищає форму.
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const date = document.querySelector("#date").value;
  const mood = Number(document.querySelector("#mood").value);
  const note = document.querySelector("#note").value.trim();
  const newEntry = {
    date: date,
    mood: mood,
    note: note,
  };
  document.dispatchEvent(new CustomEvent("mood-added", { detail: newEntry }));
  form.reset();
  noteCounter.textContent = 200;
});

const moodInput = document.querySelector("#mood");

// Під час введення перевіряє, що настрій у межах 1-5, і показує власне повідомлення про помилку.
moodInput.addEventListener("input", () => {
  if (
    moodInput.value !== "" &&
    (Number(moodInput.value) < 1 || Number(moodInput.value) > 5)
  ) {
    moodInput.setCustomValidity("Настрій має бути від 1 до 5");
  } else {
    moodInput.setCustomValidity("");
  }
});

const noteInput = document.querySelector("#note");
const noteCounter = document.querySelector("#note-counter");

// На кожне натискання клавіші оновлює лічильник символів, що залишилися до ліміту 200.
noteInput.addEventListener("input", () => {
  noteCounter.textContent = 200 - noteInput.value.length;
});

console.log("Записи настрою:", moodEntries);

// Обчислює середній настрій за всіма записами.
function calculateAverageMood(entries) {
  let sum = 0;

  for (let i = 0; i < entries.length; i++) {
    sum += entries[i].mood;
  }
  return sum / entries.length;
}

const averageMood = calculateAverageMood(moodEntries);

console.log("Середній настрій:", averageMood);

if (averageMood >= 3) {
  console.log("Гарний тиждень");
} else {
  console.log("Важкий тиждень");
}

// Повертає текстову назву настрою за оцінкою від 1 до 5.
const moodToLabel = (mood) => {
  const labels = [
    "Дуже сумний",
    "Сумний",
    "Спокійний",
    "Веселий",
    "Дуже веселий",
  ];

  return labels[mood - 1];
};

console.log("Настрій:", moodToLabel(moodEntries[0].mood));

// Ручний рендер історії записів замінено React-компонентом MoodEntry (js/mood-list.jsx).
// Функція лишилась лише для блоку записів з API (практикум 9).
function renderMoodHistory(entries, container) {
  container.innerHTML = "";

  for (const entry of entries) {
    const card = document.createElement("article");

    if (entry.mood) {
      card.dataset.mood = entry.mood;
    }
    card.classList.add("card");

    const moodLabel = moodToLabel(entry.mood);

    if (moodLabel === "Дуже сумний") {
      card.classList.add("card--very-sad");
    } else if (moodLabel === "Сумний") {
      card.classList.add("card--sad");
    } else if (moodLabel === "Спокійний") {
      card.classList.add("card--calm");
    } else if (moodLabel === "Веселий") {
      card.classList.add("card--happy");
    } else if (moodLabel === "Дуже веселий") {
      card.classList.add("card--very-happy");
    }

    const dateTitle = document.createElement("h3");
    dateTitle.textContent = entry.date || entry.title;

    const note = document.createElement("p");
    note.textContent = entry.note;

    card.append(dateTitle, note);

    if (entry.email) {
      const email = document.createElement("p");
      email.textContent = entry.email;
      card.append(email);
    }

    container.append(card);
  }
}
const averageMoodElement = document.querySelector("#avg-mood");
averageMoodElement.textContent = "Середній настрій: " + averageMood;

// Підсумок перераховується з даних сховища щоразу, коли список записів змінюється.
const totalElement = document.querySelector("aside p");
document.addEventListener("mood-entries-changed", (event) => {
  const entries = event.detail;
  const average = entries.length > 0 ? Math.round(calculateAverageMood(entries) * 10) / 10 : "-";
  totalElement.textContent = "Усього записів: " + entries.length;
  averageMoodElement.textContent = "Середній настрій: " + average;
});

const apiList = document.querySelector("#api-records");
const apiStatus = document.querySelector("#api-status");
const apiError = document.querySelector("#api-error");
const refreshButton = document.querySelector("#refresh-button");

function showLoading(isLoading) {
  apiStatus.textContent = isLoading ? "Завантаження…" : "";
  refreshButton.disabled = isLoading;
}

// Завантажує демо-записи настрою з локального сервера; обробка помилок та сама, що в практикумі 9.
async function loadData() {
  showLoading(true);
  apiError.textContent = "";
  apiList.innerHTML = "";

  try {
    const response = await fetch(API_URL, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`Сервер відповів кодом ${response.status}`);
    }

    const data = await response.json();
    console.log(data);

    // Сервер віддає записи в тій самій формі { id, date, mood, note }, тож перетворення полів не потрібне.
    renderMoodHistory(data, apiList);
  } catch (error) {
    apiError.textContent = "Записи тимчасово недоступні";
    console.error(error);
  } finally {
    showLoading(false);
  }
}

refreshButton.addEventListener("click", loadData);
loadData();
