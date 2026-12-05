let chartLoadPromise = null;
const instances = new Map();

function loadChartJs() {
  if (window.Chart) return Promise.resolve(window.Chart);
  if (chartLoadPromise) return chartLoadPromise;
  chartLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.6.2/dist/chart.umd.min.js';
    script.onload = () => resolve(window.Chart);
    script.onerror = () => { chartLoadPromise = null; reject(new Error('Library grafik tidak dapat dimuat. Periksa koneksi internet.')); };
    document.head.append(script);
  });
  return chartLoadPromise;
}

function palette() {
  const root = getComputedStyle(document.documentElement);
  return {
    primary: root.getPropertyValue('--primary').trim() || '#0F9F85',
    success: root.getPropertyValue('--success').trim() || '#159B72',
    danger: root.getPropertyValue('--danger').trim() || '#D95757',
    text: root.getPropertyValue('--text-soft').trim() || '#58716A',
    grid: root.getPropertyValue('--border').trim() || '#DCEBE6',
    surface: root.getPropertyValue('--surface').trim() || '#FFFFFF',
    chartPalette: [
      root.getPropertyValue('--primary').trim() || '#0F9F85',
      root.getPropertyValue('--success').trim() || '#159B72',
      '#69CDB0', '#0A7664', '#A5E4D0', '#3DAD8D', '#BBDDD1',
      root.getPropertyValue('--warning').trim() || '#C38A35'
    ]
  };
}

export async function renderChart(canvasId, type, labels, datasets, options = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const Chart = await loadChartJs();
  // Navigasi dapat terjadi saat CDN masih dimuat; jangan membuat chart untuk canvas yang sudah dilepas.
  if (!canvas.isConnected) return;
  const colors = palette();
  const previous = instances.get(canvasId);
  if (previous) previous.destroy();
  const isPie = type === 'doughnut';
  const formattedSets = datasets.map((dataset, index) => ({
    ...dataset,
    borderWidth: dataset.borderWidth ?? (type === 'line' ? 2 : 0),
    borderRadius: type === 'bar' ? 6 : undefined,
    tension: type === 'line' ? 0.32 : undefined,
    pointRadius: type === 'line' ? 2 : undefined,
    fill: type === 'line' ? false : undefined,
    backgroundColor: dataset.backgroundColor || (isPie
      ? colors.chartPalette
      : index === 0 ? colors.primary : index === 1 ? colors.danger : colors.success),
    borderColor: dataset.borderColor || (type === 'line' ? (index === 0 ? colors.primary : colors.success) : undefined)
  }));
  const chart = new Chart(canvas, {
    type,
    data: { labels, datasets: formattedSets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 320, easing: 'easeOutQuart' },
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      plugins: {
        legend: { display: isPie || options.legend === true, position: 'bottom', labels: { color: colors.text, boxWidth: 9, usePointStyle: true, padding: 15, font: { size: 10 } } },
        tooltip: { callbacks: { label(context) { const value = Number(context.raw) || 0; return `${context.dataset.label || context.label}: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)}`; } } }
      },
      scales: isPie ? {} : {
        x: { grid: { display: false }, ticks: { color: colors.text, maxRotation: 0, autoSkip: true, font: { size: 9 } } },
        y: { beginAtZero: type === 'bar', grid: { color: colors.grid }, ticks: { color: colors.text, font: { size: 9 }, callback(value) { return new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(value); } } }
      }
    }
  });
  instances.set(canvasId, chart);
}

export function destroyCharts() {
  for (const chart of instances.values()) chart.destroy();
  instances.clear();
}
