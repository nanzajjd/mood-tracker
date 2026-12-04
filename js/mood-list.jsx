// Обрано React 18: компоненти — це звичайні функції, а стан змінюється лише через useState,
// тож добре видно, як нові дані автоматично перемальовують інтерфейс.

function MoodEntry({ date, mood, note }) {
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
    </article>
  );
}

function MoodHistory() {
  const [entries, setEntries] = React.useState(
    moodEntries.map((entry, index) => ({ ...entry, id: index + 1 }))
  );

  React.useEffect(() => {
    function addEntry(event) {
      setEntries((current) => [...current, { ...event.detail, id: Date.now() }]);
    }

    document.addEventListener("mood-added", addEntry);
    return () => document.removeEventListener("mood-added", addEntry);
  }, []);

  return entries.map((entry) => (
    <MoodEntry key={entry.id} date={entry.date} mood={entry.mood} note={entry.note} />
  ));
}

ReactDOM.createRoot(document.getElementById("mood-history")).render(<MoodHistory />);
