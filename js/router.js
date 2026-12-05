// Практикум 13. Обрано hash-роутинг (location.hash): він працює і через Live Server, і без
// налаштування сервера. Усі «сторінки» рендеряться в один контейнер #app без перезавантаження.
const app = document.querySelector("#app");
const formPage = document.querySelector("#mark-mood");
const historyPage = document.querySelector("#history");
const apiPage = document.querySelector("#api-section");
const statsPage = document.querySelector("#stats");
const chartPage = document.querySelector("#chart-section");
const historyContainer = document.querySelector("#mood-history");
const statsSummary = document.querySelector("#stats-summary");

// Записи з IndexedDB (практикум 11): React-компонент історії надсилає їх подією mood-entries-changed.
let routerEntries = null;

// Кожна view очищує контейнер і вставляє потрібні секції. Секції — ті самі DOM-вузли,
// тому форма не перестворюється і незбережений текст у ній не губиться.
function showPage(...sections) {
  app.replaceChildren(...sections);
}

function renderHome() {
  showPage(formPage);
}

function renderHistory() {
  showPage(historyPage, apiPage);
}

// Середній настрій за період рахується функціями з практикуму 6, графік — з практикуму 12.
function renderStats() {
  showPage(statsPage, chartPage);

  if (!routerEntries) {
    statsSummary.textContent = "Завантаження…";
    return;
  }
  if (routerEntries.length === 0) {
    statsSummary.textContent = "Записів ще немає.";
    return;
  }

  const dates = routerEntries.map((entry) => entry.date).sort();
  const average = Math.round(calculateAverageMood(routerEntries) * 10) / 10;
  statsSummary.textContent =
    "За період з " + dates[0] + " по " + dates[dates.length - 1] +
    " (записів: " + routerEntries.length + ") середній настрій " + average +
    " — " + moodToLabel(Math.round(average)) + ".";
}

// Сторінка одного запису: шукає запис за параметром :id серед даних IndexedDB.
function renderEntryDetail(params) {
  if (!routerEntries) {
    const page = document.createElement("section");
    page.textContent = "Завантаження…";
    showPage(page);
    return;
  }

  const entry = routerEntries.find((item) => String(item.id) === params.id);
  if (!entry) {
    renderNotFound();
    return;
  }

  // Практикум 15. Раніше ця сторінка збиралась рядком через innerHTML, і нотатка
  // <img src=x onerror="alert('XSS')"> виконувалась як HTML (XSS). Тепер елементи створюються
  // через createElement, а дані користувача записуються лише через textContent.
  const page = document.createElement("section");

  const title = document.createElement("h2");
  title.textContent = "Запис від " + entry.date;

  const card = document.createElement("article");
  card.className = "card card--detail";
  card.dataset.mood = entry.mood;

  const mood = document.createElement("p");
  mood.textContent = "Настрій: " + entry.mood + " з 5 (" + moodToLabel(entry.mood) + ")";

  const note = document.createElement("p");
  note.textContent = "Нотатка: " + entry.note;

  const back = document.createElement("a");
  back.href = "#/history";
  back.dataset.link = "";
  back.textContent = "← До історії записів";
  const backParagraph = document.createElement("p");
  backParagraph.append(back);

  card.append(mood, note);
  page.append(title, card, backParagraph);
  showPage(page);
}

// Практикум 15: innerHTML тут залишено свідомо — розмітка статична, без даних користувача чи API.
function renderNotFound() {
  const page = document.createElement("section");
  page.innerHTML = `
    <h2>Сторінку не знайдено</h2>
    <p><a href="#/" data-link>Повернутися на головну</a></p>
  `;
  showPage(page);
}

// Таблиця маршрутів: шаблон шляху -> view-функція. :id — параметр, ключ запису в IndexedDB.
const routes = [
  { path: "/", view: renderHome },
  { path: "/history", view: renderHistory },
  { path: "/history/:id", view: renderEntryDetail },
  { path: "/stats", view: renderStats },
];

// Порівнює шлях із шаблонами по сегментах і витягує значення параметрів.
function matchRoute(path) {
  const pathParts = path.split("/").filter(Boolean);

  for (const route of routes) {
    const routeParts = route.path.split("/").filter(Boolean);
    if (routeParts.length !== pathParts.length) continue;

    const params = {};
    const isMatch = routeParts.every((part, i) => {
      if (part.startsWith(":")) {
        params[part.slice(1)] = decodeURIComponent(pathParts[i]);
        return true;
      }
      return part === pathParts[i];
    });

    if (isMatch) return { view: route.view, params };
  }
  return null;
}

function currentPath() {
  return location.hash.slice(1) || "/";
}

function render() {
  const path = currentPath();
  const match = matchRoute(path);

  if (match) {
    match.view(match.params);
  } else {
    renderNotFound();
  }

  document.querySelectorAll("nav a").forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === "#" + path);
  });
  window.scrollTo(0, 0);
}

function navigate(path) {
  location.hash = path;
}

// Внутрішні посилання з data-link не перезавантажують сторінку, а лише змінюють хеш.
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-link]");
  if (!link) return;
  event.preventDefault();
  navigate(link.getAttribute("href").slice(1));
});

// Кнопки «назад»/«вперед» змінюють хеш, і сторінка перемальовується за новим шляхом.
window.addEventListener("hashchange", render);

// Коли дані з IndexedDB завантажились чи змінились, сторінки, що від них залежать, оновлюються.
document.addEventListener("mood-entries-changed", (event) => {
  routerEntries = event.detail;
  const path = currentPath();
  if (path === "/stats" || path.startsWith("/history/")) {
    render();
  }
});

render();
