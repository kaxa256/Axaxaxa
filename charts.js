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
    primary: root.getPropertyValue('--primary').trim() || '#2563EB',
    success: root.getPropertyValue('--success').trim() || '#16A34A',
    danger: root.getPropertyValue('--danger').trim() || '#DC2626',
    text: root.getPropertyValue('--text-soft').trim() || '#64748B',
    grid: root.getPropertyValue('--border').trim() || '#E6EBF2',
    surface: root.getPropertyValue('--surface').trim() || '#FFFFFF',
    chart: Array.from({ length: 8 }, (_, index) => root.getPropertyValue(`--chart-${index + 1}`).trim()).filter(Boolean)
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
      ? (colors.chart.length ? colors.chart : [colors.primary, colors.success, colors.danger, '#D3AD78', '#9B91C4', '#7FAEB1', '#D18F69', '#8B9B98'])
      : index === 0 ? colors.primary : index === 1 ? colors.danger : colors.success),
    borderColor: dataset.borderColor || (type === 'line' ? (index === 0 ? colors.primary : colors.success) : undefined)
  }));
  const chart = new Chart(canvas, {
    type,
    data: { labels, datasets: formattedSets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 350 },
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
