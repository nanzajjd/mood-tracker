// Обрано React 18: компоненти — це звичайні функції, а стан змінюється лише через useState,
// тож добре видно, як нові дані автоматично перемальовують інтерфейс.

function MoodEntry({ date, mood, note, onDelete }) {
  const emojis = ["😢", "🙁", "😐", "🙂", "😄"];
  const labels = ["Дуже сумний", "Сумний", "Спокійний", "Веселий", "Дуже веселий"];
  const classes = ["very-sad", "sad", "calm", "happy", "very-happy"];
  const emoji = emojis[mood - 1];

  return (
    <article className={"card card--" + classes[mood - 1]} data-mood={mood}>
      <h3>{date}</h3>
      <p>
        {emoji} {labels[mood - 1]}
      </p>
      <p>{note}</p>
      <button type="button" onClick={onDelete}>
        Видалити
      </button>
    </article>
  );
}

// Практикум 11: якщо IndexedDB недоступна, застосунок працює лише з localStorage.
let indexedDbAvailable = true;

function MoodHistory() {
  const [entries, setEntries] = React.useState([]);
  const [error, setError] = React.useState("");

  // Список на екрані завжди будується з даних IndexedDB (getAllItems), копія — в localStorage.
  async function reload() {
    const items = await getAllItems();
    setEntries(items);
    saveToLocalStorage(items);
  }

  // Резервний режим без IndexedDB: змінюємо стан і одразу зберігаємо його в localStorage.
  function changeWithoutDb(change) {
    setEntries((current) => {
      const next = change(current);
      saveToLocalStorage(next);
      return next;
    });
  }

  async function removeEntry(id) {
    if (indexedDbAvailable) {
      await deleteItem(id);
      await reload();
    } else {
      changeWithoutDb((current) => current.filter((entry) => entry.id !== id));
    }
  }

  React.useEffect(() => {
    async function start() {
      try {
        await migrateFromLocalStorage();
        await reload();
      } catch (err) {
        console.error(err);
        indexedDbAvailable = false;
        setError("Сховище IndexedDB недоступне, тому записи зберігаються лише в localStorage цього браузера.");
        const saved = loadFromLocalStorage();
        changeWithoutDb(() => (saved.length > 0 ? saved : moodEntries.map((entry, index) => ({ ...entry, id: index + 1 }))));
      }
    }

    async function addEntry(event) {
      if (indexedDbAvailable) {
        await addItem(event.detail);
        await reload();
      } else {
        changeWithoutDb((current) => [...current, { ...event.detail, id: Date.now() }]);
      }
    }

    start();
    document.addEventListener("mood-added", addEntry);
    return () => document.removeEventListener("mood-added", addEntry);
  }, []);

  // Повідомляє решту сторінки (підсумок) про новий стан списку.
  React.useEffect(() => {
    document.dispatchEvent(new CustomEvent("mood-entries-changed", { detail: entries }));
  }, [entries]);

  return (
    <>
      {error && (
        <p className="error" role="alert" style={{ gridColumn: "1 / -1" }}>
          {error}
        </p>
      )}
      {entries.map((entry) => (
        <MoodEntry
          key={entry.id}
          date={entry.date}
          mood={entry.mood}
          note={entry.note}
          onDelete={() => removeEntry(entry.id)}
        />
      ))}
    </>
  );
}

ReactDOM.createRoot(document.getElementById("mood-history")).render(<MoodHistory />);
