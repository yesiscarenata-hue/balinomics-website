const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
const header = document.querySelector('.site-header');
const themeToggle = document.getElementById('themeToggle');
const navLinks = Array.from(nav?.querySelectorAll('a[href^="#"]') || []);

const themePreferenceKey = 'balinomics-theme';
let savedTheme = null;
try {
  savedTheme = window.localStorage.getItem(themePreferenceKey);
} catch (error) {
  console.error('Preferensi tema Balinomics tidak dapat dibaca.', error);
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark-mode', isDark);
  window.dispatchEvent(new Event('balinomics-theme-change'));
  if (!themeToggle) return;
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
  themeToggle.title = isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
  themeToggle.querySelector('span').textContent = isDark ? '☀' : '☾';
}

const initialTheme = savedTheme === 'dark' || savedTheme === 'light'
  ? savedTheme
  : (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(initialTheme);

themeToggle?.addEventListener('click', () => {
  const nextTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
  applyTheme(nextTheme);
  try {
    window.localStorage.setItem(themePreferenceKey, nextTheme);
  } catch (error) {
    console.error('Preferensi tema Balinomics tidak dapat disimpan.', error);
  }
});

function setActiveNav(hash) {
  navLinks.forEach((link) => {
    const isActive = link.hash === hash;
    link.classList.toggle('active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

if (menuToggle && nav) {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Tutup navigasi' : 'Buka navigasi');
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      startNavNavigation(link.hash);
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Buka navigasi');
    });
  });
}

const navSections = navLinks
  .map((link) => document.querySelector(link.hash))
  .filter(Boolean);
let navUpdatePending = false;
let pendingNavHash = null;
let navScrollTimer;

function finishNavNavigation() {
  if (!pendingNavHash) return;
  window.clearTimeout(navScrollTimer);
  setActiveNav(pendingNavHash);
  pendingNavHash = null;
}

function startNavNavigation(hash) {
  if (!navLinks.some((link) => link.hash === hash)) return;
  pendingNavHash = hash;
  setActiveNav(hash);
  window.clearTimeout(navScrollTimer);
  navScrollTimer = window.setTimeout(finishNavNavigation, 1500);
}

function updateActiveNavFromScroll() {
  const activationLine = (header?.getBoundingClientRect().height || 82) + 20;
  const currentSection = navSections
    .filter((section) => section.getBoundingClientRect().top <= activationLine)
    .pop();
  if (currentSection) setActiveNav(`#${currentSection.id}`);
}

setActiveNav(navLinks.some((link) => link.hash === window.location.hash) ? window.location.hash : '#beranda');
updateActiveNavFromScroll();

window.addEventListener('scroll', () => {
  header?.classList.toggle('scrolled', window.scrollY > 25);
  if (pendingNavHash) {
    window.clearTimeout(navScrollTimer);
    navScrollTimer = window.setTimeout(finishNavNavigation, 250);
    return;
  }
  if (!navUpdatePending) {
    navUpdatePending = true;
    window.requestAnimationFrame(() => {
      updateActiveNavFromScroll();
      navUpdatePending = false;
    });
  }
});
window.addEventListener('scrollend', finishNavNavigation);
window.addEventListener('hashchange', () => {
  if (navLinks.some((link) => link.hash === window.location.hash)) {
    startNavNavigation(window.location.hash);
  } else {
    updateActiveNavFromScroll();
  }
});

const mapMeta = {
  peta1: {
    title: 'Sebaran Fasilitas Pariwisata',
    desc: 'Hotel bintang, hotel nonbintang, serta restoran dan rumah makan.',
    src: 'maps/peta1/index.html'
  },
  peta2: {
    title: 'Sebaran PDRB per Kapita',
    desc: 'PDRB per kapita atas dasar harga berlaku pada setiap kabupaten/kota.',
    src: 'maps/peta2/index.html'
  },
  peta3: {
    title: 'Sebaran Persentase Penduduk Miskin',
    desc: 'Persentase penduduk miskin pada setiap kabupaten/kota.',
    src: 'maps/peta3/index.html'
  }
};

const frame = document.getElementById('mapFrame');
const mapTabs = Array.from(document.querySelectorAll('.map-tab'));
const mapDock = document.querySelector('.map-dock details');
const fitMapScaleButton = document.getElementById('fitMapScale');
const mapFitStatus = document.getElementById('mapFitStatus');
let activeMapKey = 'peta1';
let mapReady = false;
let pendingFit = true;
let pendingFitAnnouncement = false;

function syncMapFitButton() {
  if (fitMapScaleButton) fitMapScaleButton.disabled = false;
}

function requestActiveMapFit(announce = false) {
  if (!frame) return;

  if (!mapReady) {
    pendingFit = true;
    pendingFitAnnouncement = pendingFitAnnouncement || announce;
    frame.loading = 'eager';
    if (announce && mapFitStatus) {
      mapFitStatus.textContent = 'Peta sedang dimuat. Tampilan akan diatur setelah siap.';
    }
    return;
  }

  try {
    frame.contentWindow.postMessage({
      type: 'balinomics-fit-bali',
      mapKey: activeMapKey
    }, '*');
    if (announce && mapFitStatus) {
      mapFitStatus.textContent = 'Menyesuaikan tampilan peta ke seluruh wilayah Bali.';
    }
  } catch (error) {
    if (mapFitStatus) mapFitStatus.textContent = 'Perintah penyesuaian tampilan peta gagal dikirim.';
    console.error('Gagal mengirim perintah Fit to Bali.', error);
  }
}

window.addEventListener('message', (event) => {
  if (!frame || event.source !== frame.contentWindow || !event.data || event.data.mapKey !== activeMapKey) return;

  if (event.data.type === 'balinomics-map-ready') {
    mapReady = true;
    if (pendingFit) {
      const announce = pendingFitAnnouncement;
      pendingFit = false;
      pendingFitAnnouncement = false;
      requestActiveMapFit(announce);
    }
  } else if (event.data.type === 'balinomics-fit-result') {
    if (event.data.success) {
      if (mapFitStatus) mapFitStatus.textContent = 'Tampilan peta diatur agar seluruh wilayah Bali terlihat.';
    } else {
      if (mapFitStatus) mapFitStatus.textContent = 'Layer batas Bali belum siap. Coba kembali setelah peta selesai dimuat.';
      console.error(`Fit to Bali gagal pada ${activeMapKey}.`);
    }
  }
});

frame?.addEventListener('load', () => {
  try {
    frame.contentWindow.postMessage({
      type: 'balinomics-map-ping',
      mapKey: activeMapKey
    }, '*');
  } catch (error) {
    console.error('Tidak dapat menghubungi peta di dalam iframe.', error);
  }
});
syncMapFitButton();

fitMapScaleButton?.addEventListener('click', () => {
  requestActiveMapFit(true);
});

function selectMap(key) {
  const meta = mapMeta[key];
  if (!meta || !frame) return;

  mapTabs.forEach((button) => {
    const isActive = button.dataset.map === key;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-selected', String(isActive));
  });

  document.getElementById('mapTitle').textContent = meta.title;
  document.getElementById('mapDesc').textContent = meta.desc;
  frame.title = meta.title;
  if (!frame.src.endsWith(meta.src)) {
    activeMapKey = key;
    mapReady = false;
    pendingFit = true;
    pendingFitAnnouncement = false;
    frame.src = meta.src;
  } else {
    requestActiveMapFit();
  }
}

mapTabs.forEach((button) => {
  button.addEventListener('click', () => selectMap(button.dataset.map));
});

document.querySelectorAll('[data-map-target]').forEach((link) => {
  link.addEventListener('click', () => {
    selectMap(link.dataset.mapTarget);
    startNavNavigation('#peta');
    if (mapDock) mapDock.open = false;
  });
});

const formatNumber = (value, fractionDigits = 0) => Number(value).toLocaleString('id-ID', {
  minimumFractionDigits: fractionDigits,
  maximumFractionDigits: fractionDigits
});

const records = Array.isArray(window.BALINOMICS_DATA) ? window.BALINOMICS_DATA : [];
const tableBody = document.querySelector('#summaryTable tbody');

function renderTable() {
  if (!tableBody) return;
  if (!records.length) {
    console.error('Dataset Balinomics tidak tersedia; tabel dan grafik tidak dapat ditampilkan.');
    return;
  }

  const rows = records.map((record) => {
    const row = document.createElement('tr');
    const values = [
      record.name,
      formatNumber(record.pdrb, 2),
      `${formatNumber(record.poverty, 2)}%`,
      formatNumber(record.star),
      formatNumber(record.nonstar),
      record.restaurants === null ? 'Belum tersedia' : formatNumber(record.restaurants)
    ];

    values.forEach((value) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.appendChild(cell);
    });
    return row;
  });

  tableBody.replaceChildren(...rows);
}

function renderBarChart(containerId, valueKey, formatValue) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const availableValues = records
    .map((record) => record[valueKey])
    .filter((value) => typeof value === 'number' && Number.isFinite(value));
  const maximum = Math.max(...availableValues, 0);
  const list = document.createElement('ol');
  list.className = 'chart-list';

  records.forEach((record) => {
    const row = document.createElement('li');
    row.className = 'chart-row';

    const name = document.createElement('span');
    name.className = 'chart-region';
    name.textContent = record.name;
    row.appendChild(name);

    const value = record[valueKey];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      const missing = document.createElement('span');
      missing.className = 'chart-missing';
      missing.textContent = 'Belum tersedia';
      missing.setAttribute('aria-label', `${record.name}: data belum tersedia`);
      row.appendChild(missing);
    } else {
      const track = document.createElement('span');
      const bar = document.createElement('span');
      const label = formatValue(value);
      track.className = 'chart-track';
      track.setAttribute('role', 'img');
      track.setAttribute('aria-label', `${record.name}: ${label}`);
      bar.className = 'chart-bar';
      bar.style.width = `${maximum > 0 ? (value / maximum) * 100 : 0}%`;
      track.appendChild(bar);
      row.appendChild(track);

      const output = document.createElement('span');
      output.className = 'chart-value';
      output.textContent = label;
      row.appendChild(output);
    }

    list.appendChild(row);
  });

  container.replaceChildren(list);
}

function renderQuadrantCharts() {
  const charts = [
    {
      canvasId: 'scatterRestaurantsPdrb',
      summaryId: 'summaryRestaurantsPdrb',
      interpretationId: 'interpretationRestaurantsPdrb',
      xKey: 'restaurants',
      yKey: 'pdrb',
      xLabel: 'Jumlah restoran/rumah makan',
      yLabel: 'PDRB per kapita',
      xUnit: 'unit',
      yUnit: 'juta rupiah',
      xDigits: 0,
      yDigits: 2
    },
    {
      canvasId: 'scatterPdrbPoverty',
      summaryId: 'summaryPdrbPoverty',
      interpretationId: 'interpretationPdrbPoverty',
      xKey: 'pdrb',
      yKey: 'poverty',
      xLabel: 'PDRB per kapita',
      yLabel: 'Penduduk miskin',
      xUnit: 'juta rupiah',
      yUnit: '%',
      xDigits: 2,
      yDigits: 2
    },
    {
      canvasId: 'scatterRestaurantsPoverty',
      summaryId: 'summaryRestaurantsPoverty',
      interpretationId: 'interpretationRestaurantsPoverty',
      xKey: 'restaurants',
      yKey: 'poverty',
      xLabel: 'Jumlah restoran/rumah makan',
      yLabel: 'Penduduk miskin',
      xUnit: 'unit',
      yUnit: '%',
      xDigits: 0,
      yDigits: 2
    }
  ];
  const quadrantNames = ['Kuadran I', 'Kuadran II', 'Kuadran III', 'Kuadran IV'];
  const quadrantColors = ['#28714d', '#87b98d', '#a8b5aa', '#c59c50'];
  const scatterInstances = [];

  function rankValues(values) {
    const sorted = values
      .map((value, index) => ({ value, index }))
      .sort((left, right) => left.value - right.value);
    const ranks = new Array(values.length);
    let start = 0;

    while (start < sorted.length) {
      let end = start + 1;
      while (end < sorted.length && sorted[end].value === sorted[start].value) end += 1;
      const averageRank = ((start + 1) + end) / 2;
      for (let index = start; index < end; index += 1) {
        ranks[sorted[index].index] = averageRank;
      }
      start = end;
    }

    return ranks;
  }

  function calculateSpearman(firstValues, secondValues) {
    if (firstValues.length < 2 || firstValues.length !== secondValues.length) return null;

    const firstRanks = rankValues(firstValues);
    const secondRanks = rankValues(secondValues);
    const firstMean = firstRanks.reduce((sum, value) => sum + value, 0) / firstRanks.length;
    const secondMean = secondRanks.reduce((sum, value) => sum + value, 0) / secondRanks.length;
    let covariance = 0;
    let firstVariance = 0;
    let secondVariance = 0;

    firstRanks.forEach((value, index) => {
      const firstDifference = value - firstMean;
      const secondDifference = secondRanks[index] - secondMean;
      covariance += firstDifference * secondDifference;
      firstVariance += firstDifference ** 2;
      secondVariance += secondDifference ** 2;
    });

    const denominator = Math.sqrt(firstVariance * secondVariance);
    return denominator > 0 ? covariance / denominator : null;
  }

  function median(values) {
    const sorted = [...values].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function getQuadrant(x, y, medianX, medianY) {
    const highX = x >= medianX;
    const highY = y >= medianY;
    if (highX && highY) return 0;
    if (!highX && highY) return 1;
    if (!highX && !highY) return 2;
    return 3;
  }

  function getThemeColors() {
    const styles = window.getComputedStyle(document.body);
    return {
      text: styles.getPropertyValue('--ink').trim() || '#183b2b',
      muted: styles.getPropertyValue('--muted').trim() || '#65796c',
      grid: styles.getPropertyValue('--line').trim() || '#e1e9e1',
      surface: styles.getPropertyValue('--surface').trim() || '#ffffff'
    };
  }

  const quadrantPlugin = {
    id: 'balinomicsQuadrants',
    beforeDatasetsDraw(chart, args, options) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea) return;
      const medianX = scales.x.getPixelForValue(options.medianX);
      const medianY = scales.y.getPixelForValue(options.medianY);
      const areas = [
        [medianX, chartArea.top, chartArea.right - medianX, medianY - chartArea.top],
        [chartArea.left, chartArea.top, medianX - chartArea.left, medianY - chartArea.top],
        [chartArea.left, medianY, medianX - chartArea.left, chartArea.bottom - medianY],
        [medianX, medianY, chartArea.right - medianX, chartArea.bottom - medianY]
      ];

      ctx.save();
      areas.forEach(([x, y, width, height], index) => {
        ctx.fillStyle = `${quadrantColors[index]}13`;
        ctx.fillRect(x, y, width, height);
      });
      ctx.restore();
    },
    afterDatasetsDraw(chart, args, options) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea) return;
      const medianX = scales.x.getPixelForValue(options.medianX);
      const medianY = scales.y.getPixelForValue(options.medianY);
      const colors = getThemeColors();

      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#63786a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(medianX, chartArea.top);
      ctx.lineTo(medianX, chartArea.bottom);
      ctx.moveTo(chartArea.left, medianY);
      ctx.lineTo(chartArea.right, medianY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 10px Inter, Arial, sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'right';
      ctx.fillStyle = colors.muted;
      ctx.fillText('KUADRAN I', chartArea.right - 7, chartArea.top + 7);
      ctx.textAlign = 'left';
      ctx.fillText('KUADRAN II', chartArea.left + 7, chartArea.top + 7);
      ctx.textBaseline = 'bottom';
      ctx.textAlign = 'left';
      ctx.fillText('KUADRAN III', chartArea.left + 7, chartArea.bottom - 7);
      ctx.textAlign = 'right';
      ctx.fillText('KUADRAN IV', chartArea.right - 7, chartArea.bottom - 7);

      const labelOffsets = [
        [0, -13], [0, 15], [0, -13], [0, 15], [12, -9],
        [-12, 14], [12, 14], [-12, -9], [13, 14]
      ];
      const chartWidth = chart.width;
      const labelFontSize = chartWidth < 430 ? 8 : 9;
      chart.data.datasets[0].data.forEach((point, index) => {
        const pixel = chart.getDatasetMeta(0).data[index].getProps(['x', 'y'], true);
        const [offsetX, offsetY] = labelOffsets[index % labelOffsets.length];
        const label = point.region;
        ctx.font = `600 ${labelFontSize}px Inter, Arial, sans-serif`;
        ctx.textAlign = offsetX > 2 ? 'left' : offsetX < -2 ? 'right' : 'center';
        ctx.textBaseline = offsetY < 0 ? 'bottom' : 'top';
        const textWidth = ctx.measureText(label).width;
        const textX = pixel.x + offsetX;
        const textY = pixel.y + offsetY;
        const paddingX = 3;
        const boxX = ctx.textAlign === 'left' ? textX - paddingX
          : ctx.textAlign === 'right' ? textX - textWidth - paddingX
            : textX - textWidth / 2 - paddingX;
        const boxY = offsetY < 0 ? textY - labelFontSize - 2 : textY - 1;
        ctx.fillStyle = `${colors.surface}e8`;
        ctx.fillRect(boxX, boxY, textWidth + paddingX * 2, labelFontSize + 4);
        ctx.fillStyle = colors.text;
        ctx.fillText(label, textX, textY);
      });
      ctx.restore();
    }
  };

  function renderQuadrantSummary(config, observations, medianX, medianY) {
    const summary = document.getElementById(config.summaryId);
    const interpretation = document.getElementById(config.interpretationId);
    if (!summary || !interpretation) return;

    const groups = [[], [], [], []];
    observations.forEach((point) => {
      groups[point.quadrant].push(point.region);
    });

    const xCharacter = (index) => index === 0 || index === 3 ? 'Di atas median' : 'Di bawah median';
    const yCharacter = (index) => index === 0 || index === 1 ? 'Di atas median' : 'Di bawah median';
    const summaryItems = groups.map((regions, index) => {
      const item = document.createElement('div');
      item.className = 'quadrant-summary-item';
      item.style.setProperty('--quadrant-color', quadrantColors[index]);
      const heading = document.createElement('strong');
      heading.textContent = quadrantNames[index];
      const count = document.createElement('span');
      count.className = 'quadrant-count';
      count.textContent = `${regions.length} wilayah`;
      const description = document.createElement('small');
      description.textContent = `${config.xLabel} ${xCharacter(index).toLowerCase()}; ${config.yLabel} ${yCharacter(index).toLowerCase()}.`;
      const names = document.createElement('span');
      names.className = 'quadrant-region-names';
      names.textContent = regions.length ? regions.join(', ') : 'Tidak ada wilayah';
      item.append(heading, count, description, names);
      return item;
    });
    summary.replaceChildren(...summaryItems);

    const metrics = document.createElement('div');
    metrics.className = 'analysis-metrics';
    const rho = calculateSpearman(
      observations.map((point) => point.x),
      observations.map((point) => point.y)
    );
    const direction = rho === null ? 'Tidak dapat dihitung'
      : rho > 0 ? 'Positif' : rho < 0 ? 'Negatif' : 'Tidak ada arah';
    [
      ['Observasi lengkap (N)', String(observations.length)],
      [`Median ${config.xLabel}`, `${formatNumber(medianX, config.xDigits)} ${config.xUnit}`],
      [`Median ${config.yLabel}`, `${formatNumber(medianY, config.yDigits)} ${config.yUnit}`],
      ['Spearman (ρ)', rho === null ? 'Tidak dapat dihitung' : `${formatNumber(rho, 3)} · ${direction}`]
    ].forEach(([label, value]) => {
      const metric = document.createElement('div');
      metric.className = 'analysis-metric';
      const metricLabel = document.createElement('span');
      metricLabel.textContent = label;
      const metricValue = document.createElement('strong');
      metricValue.textContent = value;
      metric.append(metricLabel, metricValue);
      metrics.appendChild(metric);
    });
    summary.prepend(metrics);
    interpretation.textContent = rho === null
      ? `Sebaran menunjukkan posisi relatif wilayah terhadap median tiap variabel. Korelasi Spearman belum dapat dihitung dari ${observations.length} observasi lengkap.`
      : `Korelasi Spearman menunjukkan arah ${direction.toLowerCase()} (ρ = ${formatNumber(rho, 3)}; N = ${observations.length}). Nilai ini merangkum pola monotonik, bukan sebab-akibat.`;
  }

  if (!window.Chart) {
    console.error('Chart.js tidak tersedia; scatter plot analisis tidak dapat ditampilkan.');
    document.querySelectorAll('.quadrant-chart-frame').forEach((frame) => {
      const message = document.createElement('p');
      message.className = 'chart-load-error';
      message.textContent = 'Grafik tidak dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.';
      frame.replaceChildren(message);
    });
    return;
  }

  charts.forEach((config) => {
    const canvas = document.getElementById(config.canvasId);
    if (!canvas) return;
    const observations = records
      .filter((record) => Number.isFinite(record[config.xKey]) && Number.isFinite(record[config.yKey]))
      .map((record) => ({
        region: record.name,
        x: record[config.xKey],
        y: record[config.yKey]
      }));
    if (!observations.length) {
      console.error(`Tidak ada observasi lengkap untuk grafik ${config.canvasId}.`);
      return;
    }

    const medianX = median(observations.map((point) => point.x));
    const medianY = median(observations.map((point) => point.y));
    observations.forEach((point) => {
      point.quadrant = getQuadrant(point.x, point.y, medianX, medianY);
    });
    renderQuadrantSummary(config, observations, medianX, medianY);

    const colors = getThemeColors();
    const chart = new window.Chart(canvas, {
      type: 'scatter',
      data: {
        datasets: [{
          data: observations,
          pointRadius: 5,
          pointHoverRadius: 8,
          pointBorderWidth: 1.5,
          pointBorderColor: colors.surface,
          pointBackgroundColor: observations.map((point) => quadrantColors[point.quadrant]),
          pointHoverBackgroundColor: observations.map((point) => quadrantColors[point.quadrant])
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 8, right: 12, bottom: 4, left: 4 } },
        plugins: {
          legend: { display: false },
          balinomicsQuadrants: { medianX, medianY },
          tooltip: {
            displayColors: false,
            callbacks: {
              title: (items) => items[0]?.raw.region || '',
              label: (context) => {
                const point = context.raw;
                return [
                  `${config.xLabel}: ${formatNumber(point.x, config.xDigits)} ${config.xUnit}`,
                  `${config.yLabel}: ${formatNumber(point.y, config.yDigits)} ${config.yUnit}`,
                  quadrantNames[point.quadrant]
                ];
              }
            }
          }
        },
        scales: {
          x: {
            type: 'linear',
            beginAtZero: true,
            title: { display: true, text: `${config.xLabel} (${config.xUnit})`, color: colors.text, font: { weight: '600', size: 11 } },
            ticks: { color: colors.muted, maxTicksLimit: 6, callback: (value) => formatNumber(value, config.xDigits) },
            grid: { color: colors.grid }
          },
          y: {
            type: 'linear',
            beginAtZero: true,
            title: { display: true, text: `${config.yLabel} (${config.yUnit})`, color: colors.text, font: { weight: '600', size: 11 } },
            ticks: { color: colors.muted, maxTicksLimit: 6, callback: (value) => formatNumber(value, config.yDigits) },
            grid: { color: colors.grid }
          }
        }
      },
      plugins: [quadrantPlugin]
    });
    scatterInstances.push({ chart, config });
  });

  window.addEventListener('balinomics-theme-change', () => {
    scatterInstances.forEach(({ chart }) => {
      const colors = getThemeColors();
      chart.options.scales.x.title.color = colors.text;
      chart.options.scales.y.title.color = colors.text;
      chart.options.scales.x.ticks.color = colors.muted;
      chart.options.scales.y.ticks.color = colors.muted;
      chart.options.scales.x.grid.color = colors.grid;
      chart.options.scales.y.grid.color = colors.grid;
      chart.data.datasets[0].pointBorderColor = colors.surface;
      chart.update();
    });
  });
}

renderTable();
renderBarChart('restaurantsChart', 'restaurants', (value) => `${formatNumber(value)} unit`);
renderBarChart('pdrbChart', 'pdrb', (value) => `${formatNumber(value, 2)} jt`);
renderBarChart('povertyChart', 'poverty', (value) => `${formatNumber(value, 2)}%`);
renderQuadrantCharts();

document.getElementById('printData')?.addEventListener('click', () => window.print());
