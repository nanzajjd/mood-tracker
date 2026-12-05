// Практикум 12. Обрано Canvas: лінійний графік динаміки настрою за останні N записів
// з IndexedDB (практикум 11) — ламана лінія по точках значень 1-5.
const CHART_POINTS = 10;
const CHART_DURATION = 1000;
const chartCanvas = document.querySelector("#mood-chart");
const chartCtx = chartCanvas.getContext("2d");
const replayButton = document.querySelector("#chart-replay");
const pointColors = ["#6f86b8", "#9a7bb8", "#5f9a83", "#c2973f", "#cc7655"];
const pad = { left: 40, right: 24, top: 20, bottom: 40 };

let chartEntries = [];
let chartProgress = 0;
let chartStart = 0;
let chartFrameId = null;

function pointX(index, count) {
  const width = chartCanvas.width - pad.left - pad.right;
  return count === 1 ? pad.left + width / 2 : pad.left + (width * index) / (count - 1);
}

function pointY(mood) {
  const height = chartCanvas.height - pad.top - pad.bottom;
  return pad.top + (height * (5 - mood)) / 4;
}

// Малює один кадр: сітку 1-5, дати і ту частину ламаної, яку вже «пройшла» анімація.
function drawChartFrame() {
  chartCtx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
  chartCtx.font = "12px Verdana";
  chartCtx.lineWidth = 1;

  for (let mood = 1; mood <= 5; mood++) {
    const y = pointY(mood);
    chartCtx.strokeStyle = "#e3d9ea";
    chartCtx.beginPath();
    chartCtx.moveTo(pad.left, y);
    chartCtx.lineTo(chartCanvas.width - pad.right, y);
    chartCtx.stroke();
    chartCtx.fillStyle = "#514858";
    chartCtx.fillText(mood, 16, y + 4);
  }

  if (chartEntries.length === 0) {
    chartCtx.fillText("Записів ще немає", pad.left + 10, chartCanvas.height / 2);
    return;
  }

  const points = chartEntries.map((entry, index) => ({
    x: pointX(index, chartEntries.length),
    y: pointY(entry.mood),
    entry: entry,
  }));
  const drawn = chartProgress * (points.length - 1);

  chartCtx.textAlign = "center";
  for (const point of points) {
    chartCtx.fillText(point.entry.date.slice(5), point.x, chartCanvas.height - 14);
  }
  chartCtx.textAlign = "start";

  chartCtx.strokeStyle = "#5b466d";
  chartCtx.lineWidth = 3;
  chartCtx.beginPath();
  chartCtx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const part = Math.min(drawn - (i - 1), 1);
    if (part <= 0) {
      break;
    }
    const from = points[i - 1];
    chartCtx.lineTo(from.x + (points[i].x - from.x) * part, from.y + (points[i].y - from.y) * part);
  }
  chartCtx.stroke();

  points.forEach((point, index) => {
    if (index <= drawn) {
      chartCtx.fillStyle = pointColors[point.entry.mood - 1];
      chartCtx.beginPath();
      chartCtx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      chartCtx.fill();
    }
  });
}

// Цикл анімації через requestAnimationFrame: оновлює прогрес, перемальовує кадр
// і зупиняється сам, коли лінію домальовано.
function animateChart(time) {
  if (!chartStart) {
    chartStart = time;
  }
  chartProgress = Math.min((time - chartStart) / CHART_DURATION, 1);
  drawChartFrame();

  if (chartProgress < 1) {
    chartFrameId = requestAnimationFrame(animateChart);
  } else {
    chartFrameId = null;
  }
}

// Запускає анімацію заново; попередній кадр скасовується, щоб не було двох циклів одночасно.
function startChartAnimation() {
  cancelAnimationFrame(chartFrameId);
  chartProgress = 0;
  chartStart = 0;
  chartFrameId = requestAnimationFrame(animateChart);
}

// Графік реагує на зміну даних: додавання чи видалення запису перемальовує його з анімацією.
document.addEventListener("mood-entries-changed", (event) => {
  chartEntries = [...event.detail]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-CHART_POINTS);
  startChartAnimation();
});

replayButton.addEventListener("click", startChartAnimation);
