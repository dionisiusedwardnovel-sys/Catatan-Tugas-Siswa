/**
 * =========================================================================
 * TASKIFY — Sistem Manajemen Catatan Tugas Siswa
 * Frontend Interaction, State Management & Google Apps Script API Client
 * =========================================================================
 */

// 1. KONFIGURASI APLIKASI
const CONFIG = {
  // Ganti nilai di bawah atau ubah melalui modal Pengaturan API di aplikasi
  API_URL: "GANTI_DENGAN_URL_GOOGLE_APPS_SCRIPT",
  STORAGE_KEYS: {
    TASKS: "taskify_tasks_cache_v1",
    THEME: "taskify_theme",
    API_URL: "taskify_api_url",
    VIEW_MODE: "taskify_view_mode",
    HISTORY_FILTER: "taskify_history_filter"
  },
  DEFAULT_SUBJECTS: [
    "Matematika",
    "Fisika",
    "Kimia",
    "Biologi",
    "Bahasa Indonesia",
    "Bahasa Inggris",
    "Informatika",
    "Sejarah",
    "PPKn",
    "Seni Budaya",
    "PJOK",
    "Ekonomi"
  ]
};

// 2. DATA DUMMY AWAL (Untuk Demo & Mode Offline jika API belum dihubungkan)
const INITIAL_DEMO_TASKS = [
  {
    id: "TSK-001",
    judul: "Latihan Soal Trigonometri Bab 3",
    mataPelajaran: "Matematika",
    deskripsi: "Kerjakan soal nomor 1 sampai 15 di buku paket halaman 84. Tulis cara lengkap di buku tugas.",
    guru: "Dra. Sri Wahyuni",
    tanggalDiberikan: getOffsetDate(-3),
    deadline: getOffsetDate(0), // Hari ini
    prioritas: "Tinggi",
    status: "Sedang Dikerjakan",
    tanggalSelesai: "",
    catatan: "Periksa rumus sudut ganda",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "TSK-002",
    judul: "Laporan Praktikum Fotosintesis",
    mataPelajaran: "Biologi",
    deskripsi: "Susun laporan praktikum uji amilum dan Ingenhousz lengkap dengan foto dokumentasi dan pembahasan.",
    guru: "Bambang Sudarsono, M.Pd",
    tanggalDiberikan: getOffsetDate(-5),
    deadline: getOffsetDate(1), // Besok
    prioritas: "Tinggi",
    status: "Belum Dikerjakan",
    tanggalSelesai: "",
    catatan: "Kelompok 4, format PDF",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "TSK-003",
    judul: "Esai Kritik Cerpen Angkatan 2000",
    mataPelajaran: "Bahasa Indonesia",
    deskripsi: "Tulis esai analisis struktur dan nilai moral cerpen 'Robohnya Surau Kami' minimal 500 kata.",
    guru: "Nurul Hidayati, S.Pd",
    tanggalDiberikan: getOffsetDate(-4),
    deadline: getOffsetDate(4),
    prioritas: "Sedang",
    status: "Belum Dikerjakan",
    tanggalSelesai: "",
    catatan: "Gunakan font Times New Roman 12 pt",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "TSK-004",
    judul: "Membuat Aplikasi Web Portofolio HTML/CSS",
    mataPelajaran: "Informatika",
    deskripsi: "Buat web personal responsive menggunakan HTML5 semantik dan CSS Flexbox/Grid.",
    guru: "Rian Hidayat, S.Kom",
    tanggalDiberikan: getOffsetDate(-6),
    deadline: getOffsetDate(6),
    prioritas: "Sedang",
    status: "Sedang Dikerjakan",
    tanggalSelesai: "",
    catatan: "Deploy ke Vercel atau GitHub Pages",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "TSK-005",
    judul: "Makalah Perang Diponegoro (1825-1830)",
    mataPelajaran: "Sejarah",
    deskripsi: "Rangkum latar belakang, kronologi, strategi perang gerilya, dan dampaknya bagi Hindia Belanda.",
    guru: "Drs. Ahmad Mansur",
    tanggalDiberikan: getOffsetDate(-7),
    deadline: getOffsetDate(-1), // Terlambat
    prioritas: "Tinggi",
    status: "Belum Dikerjakan",
    tanggalSelesai: "",
    catatan: "Harus segera diserahkan ke guru piket",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "TSK-006",
    judul: "Tugas Video English Presentation (Procedure Text)",
    mataPelajaran: "Bahasa Inggris",
    deskripsi: "Rekam video presentasi cara membuat makanan tradisional dengan durasi 2-3 menit.",
    guru: "Miss Jessica Brown",
    tanggalDiberikan: getOffsetDate(-8),
    deadline: getOffsetDate(-2),
    prioritas: "Rendah",
    status: "Selesai",
    tanggalSelesai: getOffsetDate(-2),
    catatan: "Upload ke Google Drive kelas",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Helper kalkulasi offset tanggal YYYY-MM-DD
function getOffsetDate(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split("T")[0];
}

// 3. STATE APLIKASI
const AppState = {
  tasks: [],
  activeView: "dashboard",
  currentTheme: "light",
  apiUrl: "",
  isOnlineWithApi: false,
  isLoading: false,
  viewMode: "card", // "card" | "table"
  searchQuery: "",
  filterStatus: "all",
  filterSubject: "all",
  filterPriority: "all",
  sortBy: "deadline-asc",
  selectedCalendarDate: getOffsetDate(0),
  calendarMonth: new Date().getMonth(),
  calendarYear: new Date().getFullYear(),
  editingTaskId: null,
  taskToDeleteId: null,
  charts: {
    subjectChart: null,
    statusChart: null
  }
};

// =========================================================================
// 4. API CLIENT (GOOGLE APPS SCRIPT WEB APP)
// =========================================================================

/**
 * Fungsi Komunikasi Universal dengan Google Apps Script Web App
 * @param {string} action - Nama aksi (getTasks, createTask, updateTask, deleteTask, completeTask)
 * @param {string} method - "GET" | "POST"
 * @param {object} data - Payload data
 */
async function apiRequest(action, method = "GET", data = null) {
  const currentUrl = AppState.apiUrl || CONFIG.API_URL;

  // Cek apakah URL Google Apps Script valid sudah dikonfigurasi
  if (!currentUrl || currentUrl.includes("GANTI_DENGAN") || !currentUrl.startsWith("http")) {
    return {
      success: false,
      isMock: true,
      message: "API Google Apps Script belum dikonfigurasi. Menggunakan data lokal (LocalStorage)."
    };
  }

  try {
    let url = currentUrl;
    let options = {
      method: method,
      headers: {
        "Content-Type": "text/plain;charset=utf-8" // Menggunakan text/plain untuk menghindari CORS Preflight issue pada Apps Script
      }
    };

    if (method === "GET") {
      const queryParam = new URLSearchParams({ action, ...(data || {}) });
      url = `${currentUrl}${currentUrl.includes("?") ? "&" : "?"}${queryParam.toString()}`;
    } else if (method === "POST") {
      const payload = {
        action: action,
        data: data || {}
      };
      options.body = JSON.stringify(payload);
    }

    // Set timeout 15 detik
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    options.signal = controller.signal;

    const response = await fetch(url, options);
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP Error status: ${response.status}`);
    }

    const result = await response.json();
    return result;

  } catch (error) {
    console.warn("API Request Error:", error);
    return {
      success: false,
      isMock: true,
      message: `Gagal terhubung ke Google Apps Script: ${error.message}`
    };
  }
}

// =========================================================================
// 5. INISIALISASI & PERSISTENSI DATA
// =========================================================================

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initSettings();
  initEventListeners();
  loadInitialData();
  lucide.createIcons();
});

function initTheme() {
  const savedTheme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || "light";
  AppState.currentTheme = savedTheme;
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIcon();
}

function toggleTheme() {
  const newTheme = AppState.currentTheme === "light" ? "dark" : "light";
  AppState.currentTheme = newTheme;
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, newTheme);
  updateThemeIcon();
  showToast("info", `Mode ${newTheme === "dark" ? "Gelap" : "Terang"} diaktifkan`);
  
  // Re-render chart jika di halaman statistik
  if (AppState.activeView === "stats") {
    renderStatisticsCharts();
  }
}

function updateThemeIcon() {
  const btn = document.getElementById("themeToggleBtn");
  if (btn) {
    btn.innerHTML = AppState.currentTheme === "dark" 
      ? '<i data-lucide="sun"></i>' 
      : '<i data-lucide="moon"></i>';
    lucide.createIcons();
  }
}

function initSettings() {
  const savedUrl = localStorage.getItem(CONFIG.STORAGE_KEYS.API_URL);
  if (savedUrl) {
    AppState.apiUrl = savedUrl;
    const input = document.getElementById("apiUrlInput");
    if (input) input.value = savedUrl;
  }

  const savedViewMode = localStorage.getItem(CONFIG.STORAGE_KEYS.VIEW_MODE);
  if (savedViewMode) {
    AppState.viewMode = savedViewMode;
  }
  updateViewModeButtons();
}

/**
 * Memuat data tugas dari Google Sheets via Apps Script atau LocalStorage fallback
 */
async function loadInitialData() {
  showLoading(true);

  // 1. Coba muat dari LocalStorage terlebih dahulu untuk instant load
  const cachedData = localStorage.getItem(CONFIG.STORAGE_KEYS.TASKS);
  if (cachedData) {
    try {
      AppState.tasks = JSON.parse(cachedData);
    } catch (e) {
      AppState.tasks = [...INITIAL_DEMO_TASKS];
    }
  } else {
    AppState.tasks = [...INITIAL_DEMO_TASKS];
    saveTasksToCache();
  }

  updateApiStatusBadge(false);
  renderAllViews();

  // 2. Coba sinkronkan dengan Google Sheets jika API URL tersedia
  if (AppState.apiUrl && !AppState.apiUrl.includes("GANTI_DENGAN")) {
    const apiRes = await apiRequest("getTasks", "GET");
    if (apiRes.success && Array.isArray(apiRes.data)) {
      AppState.tasks = apiRes.data;
      AppState.isOnlineWithApi = true;
      saveTasksToCache();
      updateApiStatusBadge(true);
      showToast("success", "Berhasil sinkronisasi dengan Google Sheets!");
      renderAllViews();
    } else {
      updateApiStatusBadge(false);
    }
  }

  showLoading(false);
}

function saveTasksToCache() {
  localStorage.setItem(CONFIG.STORAGE_KEYS.TASKS, JSON.stringify(AppState.tasks));
}

function updateApiStatusBadge(isOnline) {
  AppState.isOnlineWithApi = isOnline;
  const dot = document.getElementById("apiStatusDot");
  const text = document.getElementById("apiStatusText");
  const banner = document.getElementById("offlineBanner");

  if (dot && text) {
    if (isOnline) {
      dot.className = "status-dot online";
      text.textContent = "Google Sheets Terhubung";
      if (banner) banner.style.display = "none";
    } else {
      dot.className = "status-dot";
      text.textContent = "Mode Offline (LocalStorage)";
      if (banner) banner.style.display = "flex";
    }
  }
}

// =========================================================================
// 6. EVENT LISTENERS & NAVIGASI
// =========================================================================

function initEventListeners() {
  // Navigasi Sidebar & Bottom Nav
  document.querySelectorAll("[data-nav]").forEach(item => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const targetView = item.getAttribute("data-nav");
      switchView(targetView);
    });
  });

  // Theme Toggle
  const themeBtn = document.getElementById("themeToggleBtn");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  // Modal Open Buttons
  document.querySelectorAll(".btn-open-add-modal").forEach(btn => {
    btn.addEventListener("click", () => openTaskModal());
  });

  const settingsBtn = document.getElementById("openSettingsBtn");
  if (settingsBtn) {
    settingsBtn.addEventListener("click", () => openSettingsModal());
  }

  // Search & Filters Input
  const searchInput = document.getElementById("taskSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      AppState.searchQuery = e.target.value.toLowerCase().trim();
      renderTasksView();
    });
  }

  const statusFilter = document.getElementById("taskStatusFilter");
  if (statusFilter) {
    statusFilter.addEventListener("change", (e) => {
      AppState.filterStatus = e.target.value;
      renderTasksView();
    });
  }

  const subjectFilter = document.getElementById("taskSubjectFilter");
  if (subjectFilter) {
    subjectFilter.addEventListener("change", (e) => {
      AppState.filterSubject = e.target.value;
      renderTasksView();
    });
  }

  const priorityFilter = document.getElementById("taskPriorityFilter");
  if (priorityFilter) {
    priorityFilter.addEventListener("change", (e) => {
      AppState.filterPriority = e.target.value;
      renderTasksView();
    });
  }

  const sortSelect = document.getElementById("taskSortSelect");
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      AppState.sortBy = e.target.value;
      renderTasksView();
    });
  }

  // View Mode Buttons (Card vs Table)
  const cardViewBtn = document.getElementById("viewCardBtn");
  const tableViewBtn = document.getElementById("viewTableBtn");
  if (cardViewBtn && tableViewBtn) {
    cardViewBtn.addEventListener("click", () => {
      AppState.viewMode = "card";
      localStorage.setItem(CONFIG.STORAGE_KEYS.VIEW_MODE, "card");
      updateViewModeButtons();
      renderTasksView();
    });
    tableViewBtn.addEventListener("click", () => {
      AppState.viewMode = "table";
      localStorage.setItem(CONFIG.STORAGE_KEYS.VIEW_MODE, "table");
      updateViewModeButtons();
      renderTasksView();
    });
  }

  // Form Submit Handler
  const taskForm = document.getElementById("taskForm");
  if (taskForm) {
    taskForm.addEventListener("submit", handleTaskFormSubmit);
  }

  // Settings Form Handler
  const settingsForm = document.getElementById("settingsForm");
  if (settingsForm) {
    settingsForm.addEventListener("submit", handleSettingsSubmit);
  }

  // Test API Button
  const testApiBtn = document.getElementById("testApiBtn");
  if (testApiBtn) {
    testApiBtn.addEventListener("click", handleTestApi);
  }

  // Calendar Navigation
  const prevMonthBtn = document.getElementById("prevMonthBtn");
  const nextMonthBtn = document.getElementById("nextMonthBtn");
  const todayMonthBtn = document.getElementById("todayMonthBtn");

  if (prevMonthBtn) {
    prevMonthBtn.addEventListener("click", () => {
      AppState.calendarMonth--;
      if (AppState.calendarMonth < 0) {
        AppState.calendarMonth = 11;
        AppState.calendarYear--;
      }
      renderCalendarView();
    });
  }

  if (nextMonthBtn) {
    nextMonthBtn.addEventListener("click", () => {
      AppState.calendarMonth++;
      if (AppState.calendarMonth > 11) {
        AppState.calendarMonth = 0;
        AppState.calendarYear++;
      }
      renderCalendarView();
    });
  }

  if (todayMonthBtn) {
    todayMonthBtn.addEventListener("click", () => {
      const now = new Date();
      AppState.calendarMonth = now.getMonth();
      AppState.calendarYear = now.getFullYear();
      AppState.selectedCalendarDate = getOffsetDate(0);
      renderCalendarView();
    });
  }

  // Delete Confirmation Handlers
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener("click", handleConfirmDelete);
  }

  // Export & Import Handlers
  const exportJsonBtn = document.getElementById("exportJsonBtn");
  if (exportJsonBtn) exportJsonBtn.addEventListener("click", exportDataAsJSON);

  const exportCsvBtn = document.getElementById("exportCsvBtn");
  if (exportCsvBtn) exportCsvBtn.addEventListener("click", exportDataAsCSV);

  const importJsonInput = document.getElementById("importJsonInput");
  if (importJsonInput) importJsonInput.addEventListener("change", importDataFromJSON);

  // Close modals on clicking overlay backdrop
  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        closeAllModals();
      }
    });
  });

  // Modal Close buttons
  document.querySelectorAll(".btn-close-modal").forEach(btn => {
    btn.addEventListener("click", closeAllModals);
  });
}

function updateViewModeButtons() {
  const cardBtn = document.getElementById("viewCardBtn");
  const tableBtn = document.getElementById("viewTableBtn");
  if (cardBtn && tableBtn) {
    if (AppState.viewMode === "card") {
      cardBtn.classList.add("active");
      tableBtn.classList.remove("active");
    } else {
      tableBtn.classList.add("active");
      cardBtn.classList.remove("active");
    }
  }
}

/**
 * Navigasi antar halaman / tab
 */
function switchView(viewName) {
  AppState.activeView = viewName;

  // Sembunyikan semua halaman
  document.querySelectorAll(".page-content").forEach(page => {
    page.classList.remove("active");
  });

  // Tampilkan halaman yang ditargetkan
  const targetPage = document.getElementById(`view-${viewName}`);
  if (targetPage) {
    targetPage.classList.add("active");
  }

  // Update status link aktif di Sidebar & Bottom Nav
  document.querySelectorAll("[data-nav]").forEach(item => {
    if (item.getAttribute("data-nav") === viewName) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  // Update judul header
  const titleMap = {
    dashboard: { title: "Dashboard Siswa", desc: "Pantau progres tugas dan deadline belajarmu" },
    tasks: { title: "Daftar Tugas", desc: "Kelola seluruh catatan tugas sekolahmu" },
    calendar: { title: "Kalender Tugas", desc: "Jadwal dan tenggat waktu tugas berdasarkan tanggal" },
    stats: { title: "Statistik & Progres", desc: "Analisis produktivitas dan pencapaian belajarmu" },
    history: { title: "Riwayat & Arsip", desc: "Catatan tugas yang telah diselesaikan" }
  };

  const headerTitle = document.getElementById("pageTitle");
  const headerDesc = document.getElementById("pageDescription");
  if (headerTitle && titleMap[viewName]) headerTitle.textContent = titleMap[viewName].title;
  if (headerDesc && titleMap[viewName]) headerDesc.textContent = titleMap[viewName].desc;

  // Re-render sesuai view
  if (viewName === "dashboard") renderDashboardView();
  else if (viewName === "tasks") renderTasksView();
  else if (viewName === "calendar") renderCalendarView();
  else if (viewName === "stats") renderStatisticsCharts();
  else if (viewName === "history") renderHistoryView();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderAllViews() {
  populateSubjectDropdowns();
  renderDashboardView();
  renderTasksView();
  renderCalendarView();
  renderHistoryView();
  if (AppState.activeView === "stats") renderStatisticsCharts();
  updateSidebarBadges();
}

function updateSidebarBadges() {
  const pendingCount = AppState.tasks.filter(t => t.status !== "Selesai").length;
  const badge = document.getElementById("navTasksBadge");
  if (badge) {
    badge.textContent = pendingCount;
    badge.style.display = pendingCount > 0 ? "inline-block" : "none";
  }
}

function populateSubjectDropdowns() {
  const subjects = new Set(CONFIG.DEFAULT_SUBJECTS);
  AppState.tasks.forEach(t => {
    if (t.mataPelajaran) subjects.add(t.mataPelajaran);
  });

  const subjectArray = Array.from(subjects).sort();

  // Populate Filter Dropdown
  const filterSelect = document.getElementById("taskSubjectFilter");
  if (filterSelect) {
    const currentVal = filterSelect.value;
    filterSelect.innerHTML = `<option value="all">Semua Mata Pelajaran</option>` +
      subjectArray.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
    filterSelect.value = currentVal || "all";
  }

  // Populate Form Datalist / Select
  const formSelect = document.getElementById("taskMataPelajaranInput");
  if (formSelect && formSelect.tagName === "SELECT") {
    formSelect.innerHTML = `<option value="">-- Pilih Mata Pelajaran --</option>` +
      subjectArray.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
  }
}

// =========================================================================
// 7. DASHBOARD VIEW RENDERER
// =========================================================================

function renderDashboardView() {
  const today = getOffsetDate(0);
  const now = new Date();
  
  // Hitung Tanggal Akhir Minggu Ini
  const endOfWeek = new Date();
  endOfWeek.setDate(now.getDate() + (7 - now.getDay()));
  const endOfWeekStr = endOfWeek.toISOString().split("T")[0];

  const total = AppState.tasks.length;
  const selesai = AppState.tasks.filter(t => t.status === "Selesai").length;
  const belumSelesai = AppState.tasks.filter(t => t.status === "Belum Dikerjakan").length;
  const sedangDikerjakan = AppState.tasks.filter(t => t.status === "Sedang Dikerjakan").length;
  
  const terlambat = AppState.tasks.filter(t => t.status !== "Selesai" && t.deadline && t.deadline < today).length;
  const deadlineHariIni = AppState.tasks.filter(t => t.status !== "Selesai" && t.deadline === today).length;
  const deadlineMingguIni = AppState.tasks.filter(t => t.status !== "Selesai" && t.deadline && t.deadline >= today && t.deadline <= endOfWeekStr).length;

  const rate = total > 0 ? Math.round((selesai / total) * 100) : 0;

  // Update Stat Elements
  setText("dashStatTotal", total);
  setText("dashStatSelesai", selesai);
  setText("dashStatBelum", belumSelesai + sedangDikerjakan);
  setText("dashStatTerlambat", terlambat);
  setText("dashStatHariIni", deadlineHariIni);
  setText("dashStatMingguIni", deadlineMingguIni);
  setText("dashStatRate", `${rate}%`);

  // Update Progress Bar
  const fill = document.getElementById("dashProgressFill");
  if (fill) {
    fill.style.width = `${rate}%`;
  }

  // Render Mini Lists: Prioritas Tinggi & Deadline Terdekat
  renderDashboardPriorityList();
  renderDashboardUpcomingList();
}

function renderDashboardPriorityList() {
  const container = document.getElementById("dashPriorityTasksList");
  if (!container) return;

  const highPriorityTasks = AppState.tasks
    .filter(t => t.prioritas === "Tinggi" && t.status !== "Selesai")
    .sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""))
    .slice(0, 4);

  if (highPriorityTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 24px;">
        <p style="margin: 0; color: var(--text-muted);">🎉 Tidak ada tugas prioritas tinggi yang tertunda!</p>
      </div>`;
    return;
  }

  container.innerHTML = highPriorityTasks.map(t => renderMiniTaskHtml(t)).join("");
  attachMiniTaskHandlers(container);
  lucide.createIcons();
}

function renderDashboardUpcomingList() {
  const container = document.getElementById("dashUpcomingTasksList");
  if (!container) return;

  const today = getOffsetDate(0);
  const upcomingTasks = AppState.tasks
    .filter(t => t.status !== "Selesai")
    .sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""))
    .slice(0, 4);

  if (upcomingTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 24px;">
        <p style="margin: 0; color: var(--text-muted);">Semua tugas sudah beres! Istirahatlah sejenak.</p>
      </div>`;
    return;
  }

  container.innerHTML = upcomingTasks.map(t => renderMiniTaskHtml(t)).join("");
  attachMiniTaskHandlers(container);
  lucide.createIcons();
}

function renderMiniTaskHtml(t) {
  const deadlineInfo = getDeadlineStatus(t.deadline, t.status);
  const isDone = t.status === "Selesai";

  return `
    <div class="task-mini-item" data-id="${t.id}">
      <div class="mini-left">
        <button class="check-circle-btn ${isDone ? "checked" : ""}" title="Tandai Selesai" data-action="quick-complete" data-id="${t.id}">
          <i data-lucide="check" style="width: 14px; height: 14px;"></i>
        </button>
        <div class="mini-details">
          <div class="mini-title">${escapeHtml(t.judul)}</div>
          <div class="mini-meta">
            <span class="tag-subject">${escapeHtml(t.mataPelajaran || "Umum")}</span>
            <span class="badge ${deadlineInfo.badgeClass}">
              <i data-lucide="${deadlineInfo.icon}" style="width: 12px; height: 12px;"></i>
              ${deadlineInfo.text}
            </span>
          </div>
        </div>
      </div>
      <button class="btn-icon btn-sm" title="Lihat Detail" data-action="view-details" data-id="${t.id}">
        <i data-lucide="chevron-right" style="width: 16px; height: 16px;"></i>
      </button>
    </div>
  `;
}

function attachMiniTaskHandlers(container) {
  container.querySelectorAll('[data-action="quick-complete"]').forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      toggleCompleteTask(id);
    });
  });

  container.querySelectorAll('[data-action="view-details"]').forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      openTaskDetailsModal(id);
    });
  });

  container.querySelectorAll('.task-mini-item').forEach(item => {
    item.addEventListener("click", () => {
      const id = item.getAttribute("data-id");
      openTaskDetailsModal(id);
    });
  });
}

// =========================================================================
// 8. TASKS VIEW (GRID & TABLE RENDERER)
// =========================================================================

function renderTasksView() {
  const container = document.getElementById("tasksContainer");
  if (!container) return;

  const filteredTasks = getFilteredTasks();

  if (filteredTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="inbox"></i></div>
        <h3>Tidak Ada Tugas Ditemukan</h3>
        <p>Tidak ada catatan tugas yang cocok dengan filter atau kata kunci pencarian Anda.</p>
        <button class="btn btn-primary btn-open-add-modal">
          <i data-lucide="plus"></i> Tambah Tugas Baru
        </button>
      </div>`;
    lucide.createIcons();
    return;
  }

  if (AppState.viewMode === "card") {
    container.innerHTML = `
      <div class="tasks-grid">
        ${filteredTasks.map(t => renderTaskCardHtml(t)).join("")}
      </div>`;
  } else {
    container.innerHTML = `
      <div class="table-responsive">
        <table class="task-table">
          <thead>
            <tr>
              <th style="width: 40px;">Status</th>
              <th>Judul & Deskripsi</th>
              <th>Mata Pelajaran</th>
              <th>Guru</th>
              <th>Deadline</th>
              <th>Prioritas</th>
              <th style="text-align: right;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${filteredTasks.map(t => renderTaskTableRowHtml(t)).join("")}
          </tbody>
        </table>
      </div>`;
  }

  attachTaskActionHandlers(container);
  lucide.createIcons();
}

function getFilteredTasks() {
  const today = getOffsetDate(0);

  return AppState.tasks.filter(t => {
    // 1. Search Query
    if (AppState.searchQuery) {
      const q = AppState.searchQuery;
      const matchJudul = (t.judul || "").toLowerCase().includes(q);
      const matchMapel = (t.mataPelajaran || "").toLowerCase().includes(q);
      const matchGuru = (t.guru || "").toLowerCase().includes(q);
      const matchDesc = (t.deskripsi || "").toLowerCase().includes(q);
      if (!matchJudul && !matchMapel && !matchGuru && !matchDesc) return false;
    }

    // 2. Status Filter
    if (AppState.filterStatus !== "all") {
      if (AppState.filterStatus === "terlambat") {
        if (t.status === "Selesai" || !t.deadline || t.deadline >= today) return false;
      } else if (t.status !== AppState.filterStatus) {
        return false;
      }
    }

    // 3. Subject Filter
    if (AppState.filterSubject !== "all" && t.mataPelajaran !== AppState.filterSubject) {
      return false;
    }

    // 4. Priority Filter
    if (AppState.filterPriority !== "all" && t.prioritas !== AppState.filterPriority) {
      return false;
    }

    return true;
  }).sort((a, b) => {
    // Sorting
    switch (AppState.sortBy) {
      case "deadline-asc":
        return (a.deadline || "9999-99-99").localeCompare(b.deadline || "9999-99-99");
      case "deadline-desc":
        return (b.deadline || "").localeCompare(a.deadline || "");
      case "created-desc":
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      case "priority-desc":
        const weight = { "Tinggi": 3, "Sedang": 2, "Rendah": 1 };
        return (weight[b.prioritas] || 0) - (weight[a.prioritas] || 0);
      default:
        return 0;
    }
  });
}

function renderTaskCardHtml(t) {
  const deadlineInfo = getDeadlineStatus(t.deadline, t.status);
  const isDone = t.status === "Selesai";
  const priorityClass = `badge-priority-${(t.prioritas || "sedang").toLowerCase()}`;
  const statusClass = t.status === "Selesai" ? "badge-status-selesai" : (t.status === "Sedang Dikerjakan" ? "badge-status-sedang" : "badge-status-belum");

  return `
    <div class="task-card ${isDone ? "status-selesai" : ""}" data-id="${t.id}">
      <div>
        <div class="task-card-header">
          <span class="tag-subject">${escapeHtml(t.mataPelajaran || "Umum")}</span>
          <div style="display: flex; gap: 6px;">
            <span class="badge ${priorityClass}">${escapeHtml(t.prioritas || "Sedang")}</span>
            <span class="badge ${statusClass}">${escapeHtml(t.status || "Belum")}</span>
          </div>
        </div>

        <h4 class="task-card-title">${escapeHtml(t.judul)}</h4>
        <p class="task-card-desc">${escapeHtml(t.deskripsi || "Tidak ada deskripsi rinci.")}</p>
      </div>

      <div>
        <div class="task-card-meta">
          <div class="meta-row">
            <span class="meta-item"><i data-lucide="user" style="width: 14px; height: 14px;"></i> ${escapeHtml(t.guru || "-")}</span>
            <span class="badge ${deadlineInfo.badgeClass}">
              <i data-lucide="${deadlineInfo.icon}" style="width: 12px; height: 12px;"></i>
              ${deadlineInfo.text}
            </span>
          </div>
          <div class="meta-row" style="font-size: 11px; color: var(--text-subtle);">
            <span>Tenggat: ${formatDateIndo(t.deadline)}</span>
            <span>ID: ${t.id}</span>
          </div>
        </div>

        <div class="task-card-actions">
          <button class="btn btn-sm ${isDone ? "btn-secondary" : "btn-success"}" data-action="toggle-complete" data-id="${t.id}">
            <i data-lucide="${isDone ? "rotate-ccw" : "check"}" style="width: 14px; height: 14px;"></i>
            ${isDone ? "Batal Selesai" : "Selesai"}
          </button>

          <div class="card-action-btns">
            <button class="btn-icon btn-sm" title="Edit Tugas" data-action="edit-task" data-id="${t.id}">
              <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
            </button>
            <button class="btn-icon btn-sm" title="Hapus Tugas" data-action="delete-task" data-id="${t.id}" style="color: var(--danger);">
              <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderTaskTableRowHtml(t) {
  const deadlineInfo = getDeadlineStatus(t.deadline, t.status);
  const isDone = t.status === "Selesai";
  const priorityClass = `badge-priority-${(t.prioritas || "sedang").toLowerCase()}`;
  const statusClass = t.status === "Selesai" ? "badge-status-selesai" : (t.status === "Sedang Dikerjakan" ? "badge-status-sedang" : "badge-status-belum");

  return `
    <tr class="${isDone ? "completed" : ""}" data-id="${t.id}">
      <td>
        <button class="check-circle-btn ${isDone ? "checked" : ""}" title="${isDone ? "Batal Selesai" : "Tandai Selesai"}" data-action="toggle-complete" data-id="${t.id}">
          <i data-lucide="check" style="width: 14px; height: 14px;"></i>
        </button>
      </td>
      <td>
        <div class="table-title">${escapeHtml(t.judul)}</div>
        <div class="table-desc">${escapeHtml(t.deskripsi || "-")}</div>
      </td>
      <td>
        <span class="tag-subject">${escapeHtml(t.mataPelajaran || "Umum")}</span>
      </td>
      <td>
        <span style="font-size: 12px; color: var(--text-muted);">${escapeHtml(t.guru || "-")}</span>
      </td>
      <td>
        <span class="badge ${deadlineInfo.badgeClass}">
          <i data-lucide="${deadlineInfo.icon}" style="width: 12px; height: 12px;"></i>
          ${formatDateIndo(t.deadline)} (${deadlineInfo.text})
        </span>
      </td>
      <td>
        <span class="badge ${priorityClass}">${escapeHtml(t.prioritas || "Sedang")}</span>
      </td>
      <td style="text-align: right;">
        <div style="display: inline-flex; gap: 6px;">
          <button class="btn-icon btn-sm" title="Edit Tugas" data-action="edit-task" data-id="${t.id}">
            <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
          </button>
          <button class="btn-icon btn-sm" title="Hapus Tugas" data-action="delete-task" data-id="${t.id}" style="color: var(--danger);">
            <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
          </button>
        </div>
      </td>
    </tr>
  `;
}

function attachTaskActionHandlers(container) {
  container.querySelectorAll('[data-action="toggle-complete"]').forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      toggleCompleteTask(id);
    });
  });

  container.querySelectorAll('[data-action="edit-task"]').forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      openTaskModal(id);
    });
  });

  container.querySelectorAll('[data-action="delete-task"]').forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      openDeleteConfirmationModal(id);
    });
  });
}

// =========================================================================
// 9. KALENDER TUGAS INTERAKTIF
// =========================================================================

function renderCalendarView() {
  const monthTitle = document.getElementById("calendarMonthTitle");
  const calendarGrid = document.getElementById("calendarGrid");
  const sidebarList = document.getElementById("calendarSelectedTasksList");
  const selectedDateText = document.getElementById("calendarSelectedDateText");

  if (!calendarGrid) return;

  const year = AppState.calendarYear;
  const month = AppState.calendarMonth;

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  if (monthTitle) {
    monthTitle.textContent = `${monthNames[month]} ${year}`;
  }

  // Hari pertama bulan (0 = Minggu, 1 = Senin, ...)
  const firstDayIndex = new Date(year, month, 1).getDay();
  // Total hari dalam bulan ini
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  // Total hari dalam bulan lalu
  const prevMonthTotalDays = new Date(year, month, 0).getDate();

  const todayStr = getOffsetDate(0);

  // Buat mapping tugas per tanggal deadline
  const tasksByDate = {};
  AppState.tasks.forEach(t => {
    if (t.deadline) {
      if (!tasksByDate[t.deadline]) tasksByDate[t.deadline] = [];
      tasksByDate[t.deadline].push(t);
    }
  });

  let gridHtml = `
    <div class="calendar-day-head">Min</div>
    <div class="calendar-day-head">Sen</div>
    <div class="calendar-day-head">Sel</div>
    <div class="calendar-day-head">Rab</div>
    <div class="calendar-day-head">Kam</div>
    <div class="calendar-day-head">Jum</div>
    <div class="calendar-day-head">Sab</div>
  `;

  // 1. Tanggal dari bulan sebelumnya (padding awal)
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const prevDateNum = prevMonthTotalDays - i;
    gridHtml += `
      <div class="calendar-cell other-month">
        <div class="calendar-date-num">${prevDateNum}</div>
      </div>`;
  }

  // 2. Tanggal bulan aktif
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === AppState.selectedCalendarDate;
    const tasksOnThisDay = tasksByDate[dateStr] || [];

    // Dot indicators
    let dotsHtml = "";
    if (tasksOnThisDay.length > 0) {
      const hasOverdue = tasksOnThisDay.some(t => t.status !== "Selesai" && dateStr < todayStr);
      const hasHigh = tasksOnThisDay.some(t => t.prioritas === "Tinggi" && t.status !== "Selesai");
      const allCompleted = tasksOnThisDay.every(t => t.status === "Selesai");

      let dotClass = "";
      if (allCompleted) dotClass = "completed";
      else if (hasOverdue) dotClass = "overdue";
      else if (hasHigh) dotClass = "high";

      dotsHtml = `
        <div class="calendar-indicators">
          <div class="cal-dot ${dotClass}"></div>
          ${tasksOnThisDay.length > 1 ? `<span style="font-size: 9px; font-weight: 700;">+${tasksOnThisDay.length - 1}</span>` : ""}
        </div>`;
    }

    gridHtml += `
      <div class="calendar-cell ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}" data-date="${dateStr}">
        <div class="calendar-date-num">${d}</div>
        ${dotsHtml}
      </div>`;
  }

  // 3. Tanggal dari bulan berikutnya (padding akhir hingga 35 atau 42 cell)
  const totalCellsRendered = firstDayIndex + totalDaysInMonth;
  const remainingCells = (totalCellsRendered > 35 ? 42 : 35) - totalCellsRendered;
  for (let nextD = 1; nextD <= remainingCells; nextD++) {
    gridHtml += `
      <div class="calendar-cell other-month">
        <div class="calendar-date-num">${nextD}</div>
      </div>`;
  }

  calendarGrid.innerHTML = gridHtml;

  // Event handler memilih tanggal
  calendarGrid.querySelectorAll(".calendar-cell[data-date]").forEach(cell => {
    cell.addEventListener("click", () => {
      const date = cell.getAttribute("data-date");
      AppState.selectedCalendarDate = date;
      renderCalendarView();
    });
  });

  // Render Sidebar List Tugas pada Tanggal Terpilih
  if (selectedDateText) {
    selectedDateText.textContent = formatDateIndo(AppState.selectedCalendarDate);
  }

  if (sidebarList) {
    const selectedDateTasks = AppState.tasks.filter(t => t.deadline === AppState.selectedCalendarDate);

    if (selectedDateTasks.length === 0) {
      sidebarList.innerHTML = `
        <div class="empty-state" style="padding: 24px;">
          <p style="margin: 0; color: var(--text-muted);">Tidak ada deadline tugas pada tanggal ini.</p>
        </div>`;
    } else {
      sidebarList.innerHTML = selectedDateTasks.map(t => renderMiniTaskHtml(t)).join("");
      attachMiniTaskHandlers(sidebarList);
    }
  }

  lucide.createIcons();
}

// =========================================================================
// 10. STATISTIK & CHART.JS ENGINE
// =========================================================================

function renderStatisticsCharts() {
  if (typeof Chart === "undefined") {
    console.warn("Chart.js belum dimuat.");
    return;
  }

  const isDark = AppState.currentTheme === "dark";
  const textColor = isDark ? "#94A3B8" : "#64748B";
  const gridColor = isDark ? "#334155" : "#E2E8F0";

  // 1. Data Distribusi Mata Pelajaran
  const subjectCounts = {};
  AppState.tasks.forEach(t => {
    const s = t.mataPelajaran || "Lainnya";
    subjectCounts[s] = (subjectCounts[s] || 0) + 1;
  });

  const subjectLabels = Object.keys(subjectCounts);
  const subjectData = Object.values(subjectCounts);

  // 2. Data Distribusi Status
  const today = getOffsetDate(0);
  const selesai = AppState.tasks.filter(t => t.status === "Selesai").length;
  const sedang = AppState.tasks.filter(t => t.status === "Sedang Dikerjakan").length;
  const belum = AppState.tasks.filter(t => t.status === "Belum Dikerjakan" && (!t.deadline || t.deadline >= today)).length;
  const terlambat = AppState.tasks.filter(t => t.status !== "Selesai" && t.deadline && t.deadline < today).length;

  // Chart 1: Bar Chart per Mapel
  const canvasSubject = document.getElementById("chartSubjectBar");
  if (canvasSubject) {
    if (AppState.charts.subjectChart) {
      AppState.charts.subjectChart.destroy();
    }

    AppState.charts.subjectChart = new Chart(canvasSubject, {
      type: "bar",
      data: {
        labels: subjectLabels.length > 0 ? subjectLabels : ["Belum ada tugas"],
        datasets: [{
          label: "Jumlah Tugas",
          data: subjectData.length > 0 ? subjectData : [0],
          backgroundColor: "#4F46E5",
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor, font: { family: "Plus Jakarta Sans" } }
          },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: textColor, font: { family: "Plus Jakarta Sans" } },
            grid: { color: gridColor }
          }
        }
      }
    });
  }

  // Chart 2: Doughnut Chart Status
  const canvasStatus = document.getElementById("chartStatusDoughnut");
  if (canvasStatus) {
    if (AppState.charts.statusChart) {
      AppState.charts.statusChart.destroy();
    }

    AppState.charts.statusChart = new Chart(canvasStatus, {
      type: "doughnut",
      data: {
        labels: ["Selesai", "Sedang Dikerjakan", "Belum Dikerjakan", "Terlambat"],
        datasets: [{
          data: [selesai, sedang, belum, terlambat],
          backgroundColor: ["#10B981", "#3B82F6", "#94A3B8", "#EF4444"],
          borderWidth: 2,
          borderColor: isDark ? "#1E293B" : "#FFFFFF"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: textColor, font: { family: "Plus Jakarta Sans", size: 12 } }
          }
        },
        cutout: "68%"
      }
    });
  }

  // Update Insights
  const total = AppState.tasks.length;
  const rate = total > 0 ? Math.round((selesai / total) * 100) : 0;
  let topSubject = "-";
  let maxCount = 0;
  for (const [sub, count] of Object.entries(subjectCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topSubject = `${sub} (${count} tugas)`;
    }
  }

  setText("statsInsightRate", `${rate}%`);
  setText("statsInsightTopSubject", topSubject);
  setText("statsInsightOverdue", terlambat);
}

// =========================================================================
// 11. RIWAYAT & ARSIP TUGAS
// =========================================================================

function renderHistoryView() {
  const container = document.getElementById("historyContainer");
  if (!container) return;

  const completedTasks = AppState.tasks
    .filter(t => t.status === "Selesai")
    .sort((a, b) => (b.tanggalSelesai || b.updatedAt || "").localeCompare(a.tanggalSelesai || a.updatedAt || ""));

  if (completedTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="archive"></i></div>
        <h3>Belum Ada Riwayat Tugas Selesai</h3>
        <p>Selesaikan tugas pertamamu untuk mencatat rekam jejak prestasimu di sini!</p>
      </div>`;
    lucide.createIcons();
    return;
  }

  container.innerHTML = `
    <div class="table-responsive">
      <table class="task-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Judul Tugas</th>
            <th>Mata Pelajaran</th>
            <th>Tenggat Waktu</th>
            <th>Tanggal Selesai</th>
            <th>Catatan</th>
            <th style="text-align: right;">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${completedTasks.map(t => `
            <tr data-id="${t.id}">
              <td style="font-weight: 700; color: var(--text-subtle);">${t.id}</td>
              <td>
                <div class="table-title">${escapeHtml(t.judul)}</div>
                <div class="table-desc">${escapeHtml(t.deskripsi || "-")}</div>
              </td>
              <td><span class="tag-subject">${escapeHtml(t.mataPelajaran || "Umum")}</span></td>
              <td>${formatDateIndo(t.deadline)}</td>
              <td><span class="badge badge-status-selesai"><i data-lucide="check-circle-2" style="width: 12px; height: 12px;"></i> ${formatDateIndo(t.tanggalSelesai || t.deadline)}</span></td>
              <td style="font-size: 12px; color: var(--text-muted);">${escapeHtml(t.catatan || "-")}</td>
              <td style="text-align: right;">
                <button class="btn btn-sm btn-secondary" data-action="reopen-task" data-id="${t.id}">
                  <i data-lucide="rotate-ccw" style="width: 14px; height: 14px;"></i> Buka Lagi
                </button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>`;

  container.querySelectorAll('[data-action="reopen-task"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      toggleCompleteTask(id);
    });
  });

  lucide.createIcons();
}

// =========================================================================
// 12. CRUD OPERATIONS (CREATE, READ, UPDATE, DELETE, COMPLETE)
// =========================================================================

/**
 * Handle submit Tambah / Edit Tugas
 */
async function handleTaskFormSubmit(e) {
  e.preventDefault();

  const judul = document.getElementById("taskJudulInput").value.trim();
  const mataPelajaran = document.getElementById("taskMataPelajaranInput").value.trim();
  const deskripsi = document.getElementById("taskDeskripsiInput").value.trim();
  const guru = document.getElementById("taskGuruInput").value.trim();
  const tanggalDiberikan = document.getElementById("taskTanggalDiberikanInput").value;
  const deadline = document.getElementById("taskDeadlineInput").value;
  const prioritas = document.getElementById("taskPrioritasInput").value;
  const status = document.getElementById("taskStatusInput").value;
  const catatan = document.getElementById("taskCatatanInput").value.trim();

  // Validasi Input Frontend
  if (!judul) {
    showToast("error", "Judul tugas wajib diisi!");
    return;
  }
  if (!deadline) {
    showToast("error", "Tenggat waktu (deadline) wajib diisi!");
    return;
  }

  showLoading(true);

  const nowIso = new Date().toISOString();
  const todayStr = getOffsetDate(0);

  if (AppState.editingTaskId) {
    // Mode EDIT
    const existingIndex = AppState.tasks.findIndex(t => t.id === AppState.editingTaskId);
    if (existingIndex !== -1) {
      const updatedTask = {
        ...AppState.tasks[existingIndex],
        judul,
        mataPelajaran: mataPelajaran || "Umum",
        deskripsi,
        guru: guru || "-",
        tanggalDiberikan: tanggalDiberikan || todayStr,
        deadline,
        prioritas,
        status,
        tanggalSelesai: status === "Selesai" ? (AppState.tasks[existingIndex].tanggalSelesai || todayStr) : "",
        catatan,
        updatedAt: nowIso
      };

      AppState.tasks[existingIndex] = updatedTask;
      saveTasksToCache();
      renderAllViews();
      closeAllModals();

      showToast("success", `Tugas ${updatedTask.id} berhasil diperbarui!`);

      // Sync ke Google Sheets di background jika online
      if (AppState.isOnlineWithApi) {
        apiRequest("updateTask", "POST", updatedTask).then(res => {
          if (!res.success) console.warn("Sync update failed:", res.message);
        });
      }
    }
  } else {
    // Mode CREATE
    const newId = generateLocalId();
    const newTask = {
      id: newId,
      judul,
      mataPelajaran: mataPelajaran || "Umum",
      deskripsi,
      guru: guru || "-",
      tanggalDiberikan: tanggalDiberikan || todayStr,
      deadline,
      prioritas: prioritas || "Sedang",
      status: status || "Belum Dikerjakan",
      tanggalSelesai: status === "Selesai" ? todayStr : "",
      catatan,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    AppState.tasks.unshift(newTask);
    saveTasksToCache();
    renderAllViews();
    closeAllModals();

    showToast("success", `Tugas baru (${newId}) berhasil ditambahkan!`);

    // Sync ke Google Sheets jika online
    if (AppState.isOnlineWithApi) {
      apiRequest("createTask", "POST", newTask).then(res => {
        if (res.success && res.data && res.data.id) {
          // Ganti ID lokal dengan ID dari server jika berbeda
          const idx = AppState.tasks.findIndex(t => t.id === newId);
          if (idx !== -1) {
            AppState.tasks[idx].id = res.data.id;
            saveTasksToCache();
            renderAllViews();
          }
        }
      });
    }
  }

  showLoading(false);
}

function generateLocalId() {
  let max = 0;
  AppState.tasks.forEach(t => {
    if (t.id && t.id.startsWith("TSK-")) {
      const num = parseInt(t.id.replace("TSK-", ""), 10);
      if (!isNaN(num) && num > max) max = num;
    }
  });
  return `TSK-${String(max + 1).padStart(3, "0")}`;
}

/**
 * Toggle Selesai / Belum Selesai Tugas
 */
async function toggleCompleteTask(id) {
  const task = AppState.tasks.find(t => t.id === id);
  if (!task) return;

  const isDone = task.status === "Selesai";
  task.status = isDone ? "Belum Dikerjakan" : "Selesai";
  task.tanggalSelesai = isDone ? "" : getOffsetDate(0);
  task.updatedAt = new Date().toISOString();

  saveTasksToCache();
  renderAllViews();

  if (isDone) {
    showToast("info", `Status tugas ${id} dikembalikan ke Belum Dikerjakan`);
  } else {
    showToast("success", `🎉 Mantap! Tugas ${id} berhasil diselesaikan!`);
  }

  // Sinkronisasi ke backend jika terhubung
  if (AppState.isOnlineWithApi) {
    if (!isDone) {
      apiRequest("completeTask", "POST", { id }).catch(console.warn);
    } else {
      apiRequest("updateTask", "POST", task).catch(console.warn);
    }
  }
}

/**
 * Hapus Tugas dengan Konfirmasi
 */
function openDeleteConfirmationModal(id) {
  AppState.taskToDeleteId = id;
  const task = AppState.tasks.find(t => t.id === id);
  if (!task) return;

  const titleElem = document.getElementById("deleteTaskTitle");
  if (titleElem) titleElem.textContent = `"${task.judul}" (${task.id})`;

  const modal = document.getElementById("deleteModal");
  if (modal) modal.classList.add("active");
}

async function handleConfirmDelete() {
  const id = AppState.taskToDeleteId;
  if (!id) return;

  AppState.tasks = AppState.tasks.filter(t => t.id !== id);
  saveTasksToCache();
  renderAllViews();
  closeAllModals();

  showToast("success", `Tugas ${id} berhasil dihapus.`);

  if (AppState.isOnlineWithApi) {
    apiRequest("deleteTask", "POST", { id }).catch(console.warn);
  }

  AppState.taskToDeleteId = null;
}

// =========================================================================
// 13. MODALS MANAGEMENT & FORM FILLING
// =========================================================================

function openTaskModal(taskId = null) {
  AppState.editingTaskId = taskId;
  const modal = document.getElementById("taskModal");
  const modalTitle = document.getElementById("taskModalTitle");
  const form = document.getElementById("taskForm");
  if (!modal || !form) return;

  form.reset();

  if (taskId) {
    const task = AppState.tasks.find(t => t.id === taskId);
    if (task) {
      if (modalTitle) modalTitle.innerHTML = `<i data-lucide="edit-3"></i> Edit Tugas (${task.id})`;
      document.getElementById("taskJudulInput").value = task.judul || "";
      document.getElementById("taskMataPelajaranInput").value = task.mataPelajaran || "";
      document.getElementById("taskDeskripsiInput").value = task.deskripsi || "";
      document.getElementById("taskGuruInput").value = task.guru || "";
      document.getElementById("taskTanggalDiberikanInput").value = task.tanggalDiberikan || getOffsetDate(0);
      document.getElementById("taskDeadlineInput").value = task.deadline || getOffsetDate(1);
      document.getElementById("taskPrioritasInput").value = task.prioritas || "Sedang";
      document.getElementById("taskStatusInput").value = task.status || "Belum Dikerjakan";
      document.getElementById("taskCatatanInput").value = task.catatan || "";
    }
  } else {
    if (modalTitle) modalTitle.innerHTML = `<i data-lucide="plus-circle"></i> Tambah Tugas Baru`;
    document.getElementById("taskTanggalDiberikanInput").value = getOffsetDate(0);
    document.getElementById("taskDeadlineInput").value = getOffsetDate(2);
    document.getElementById("taskPrioritasInput").value = "Sedang";
    document.getElementById("taskStatusInput").value = "Belum Dikerjakan";
  }

  modal.classList.add("active");
  lucide.createIcons();
}

function openTaskDetailsModal(taskId) {
  const task = AppState.tasks.find(t => t.id === taskId);
  if (!task) return;

  const modal = document.getElementById("taskDetailsModal");
  if (!modal) return;

  const deadlineInfo = getDeadlineStatus(task.deadline, task.status);

  setText("detailModalTitle", task.judul);
  setText("detailModalId", task.id);
  setText("detailModalSubject", task.mataPelajaran || "Umum");
  setText("detailModalDesc", task.deskripsi || "Tidak ada deskripsi rinci.");
  setText("detailModalTeacher", task.guru || "-");
  setText("detailModalGivenDate", formatDateIndo(task.tanggalDiberikan));
  setText("detailModalDeadline", formatDateIndo(task.deadline));
  setText("detailModalPriority", task.prioritas || "Sedang");
  setText("detailModalStatus", task.status || "Belum Dikerjakan");
  setText("detailModalNotes", task.catatan || "-");

  const badgeElem = document.getElementById("detailModalUrgency");
  if (badgeElem) {
    badgeElem.className = `badge ${deadlineInfo.badgeClass}`;
    badgeElem.innerHTML = `<i data-lucide="${deadlineInfo.icon}" style="width: 12px; height: 12px;"></i> ${deadlineInfo.text}`;
  }

  // Setup tombol edit & complete di dalam modal detail
  const editBtn = document.getElementById("detailModalEditBtn");
  if (editBtn) {
    editBtn.onclick = () => {
      closeAllModals();
      openTaskModal(task.id);
    };
  }

  const completeBtn = document.getElementById("detailModalCompleteBtn");
  if (completeBtn) {
    const isDone = task.status === "Selesai";
    completeBtn.innerHTML = `<i data-lucide="${isDone ? "rotate-ccw" : "check"}"></i> ${isDone ? "Batal Selesai" : "Tandai Selesai"}`;
    completeBtn.onclick = () => {
      toggleCompleteTask(task.id);
      closeAllModals();
    };
  }

  modal.classList.add("active");
  lucide.createIcons();
}

function openSettingsModal() {
  const modal = document.getElementById("settingsModal");
  if (!modal) return;

  const input = document.getElementById("apiUrlInput");
  if (input) input.value = AppState.apiUrl || "";

  modal.classList.add("active");
}

function handleSettingsSubmit(e) {
  e.preventDefault();
  const input = document.getElementById("apiUrlInput");
  const newUrl = input.value.trim();

  AppState.apiUrl = newUrl;
  localStorage.setItem(CONFIG.STORAGE_KEYS.API_URL, newUrl);
  closeAllModals();

  showToast("info", "Konfigurasi URL Google Apps Script disimpan. Mencoba sinkronisasi...");
  loadInitialData();
}

async function handleTestApi() {
  const input = document.getElementById("apiUrlInput");
  const testUrl = input.value.trim();

  if (!testUrl || !testUrl.startsWith("http")) {
    showToast("error", "Format URL Google Apps Script tidak valid!");
    return;
  }

  const testBtn = document.getElementById("testApiBtn");
  if (testBtn) {
    testBtn.disabled = true;
    testBtn.textContent = "Menguji...";
  }

  const result = await apiRequest("getTasks", "GET");

  if (testBtn) {
    testBtn.disabled = false;
    testBtn.innerHTML = `<i data-lucide="activity"></i> Uji Koneksi`;
    lucide.createIcons();
  }

  if (result.success) {
    showToast("success", `✅ Koneksi Berhasil! Ditemukan ${Array.isArray(result.data) ? result.data.length : 0} tugas di Google Sheets.`);
  } else {
    showToast("error", `❌ Gagal: ${result.message}`);
  }
}

function closeAllModals() {
  document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("active"));
}

// =========================================================================
// 14. EXPORT & IMPORT DATA (JSON & CSV)
// =========================================================================

function exportDataAsJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(AppState.tasks, null, 2));
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `taskify_backup_${getOffsetDate(0)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast("success", "File cadangan JSON berhasil diunduh!");
}

function exportDataAsCSV() {
  if (AppState.tasks.length === 0) {
    showToast("warning", "Belum ada data tugas untuk diekspor.");
    return;
  }

  const headers = ["ID", "Judul", "Mata Pelajaran", "Deskripsi", "Guru", "Tanggal Diberikan", "Deadline", "Prioritas", "Status", "Tanggal Selesai", "Catatan"];
  const rows = AppState.tasks.map(t => [
    `"${t.id || ""}"`,
    `"${(t.judul || "").replace(/"/g, '""')}"`,
    `"${(t.mataPelajaran || "").replace(/"/g, '""')}"`,
    `"${(t.deskripsi || "").replace(/"/g, '""')}"`,
    `"${(t.guru || "").replace(/"/g, '""')}"`,
    `"${t.tanggalDiberikan || ""}"`,
    `"${t.deadline || ""}"`,
    `"${t.prioritas || ""}"`,
    `"${t.status || ""}"`,
    `"${t.tanggalSelesai || ""}"`,
    `"${(t.catatan || "").replace(/"/g, '""')}"`
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `taskify_tugas_${getOffsetDate(0)}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast("success", "File CSV berhasil diekspor!");
}

function importDataFromJSON(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      if (Array.isArray(parsed)) {
        AppState.tasks = parsed;
        saveTasksToCache();
        renderAllViews();
        showToast("success", `Berhasil memuat ${parsed.length} tugas dari file JSON!`);
      } else {
        showToast("error", "Format file JSON tidak valid.");
      }
    } catch (err) {
      showToast("error", "Gagal membaca file cadangan JSON.");
    }
  };
  reader.readAsText(file);
  e.target.value = ""; // Reset input
}

// =========================================================================
// 15. UTILITIES & TOAST NOTIFICATION SYSTEM
// =========================================================================

/**
 * Toast notification generator
 * @param {"success" | "error" | "warning" | "info"} type 
 * @param {string} message 
 * @param {string} title 
 */
function showToast(type, message, title = "") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const titles = {
    success: title || "Berhasil",
    error: title || "Gagal",
    warning: title || "Perhatian",
    info: title || "Info"
  };

  const icons = {
    success: "check-circle-2",
    error: "alert-triangle",
    warning: "alert-circle",
    info: "info"
  };

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon"><i data-lucide="${icons[type]}"></i></div>
    <div class="toast-content">
      <div class="toast-title">${titles[type]}</div>
      <div class="toast-message">${escapeHtml(message)}</div>
    </div>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.classList.add("toast-exit");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function getDeadlineStatus(deadlineStr, status) {
  if (status === "Selesai") {
    return { badgeClass: "badge-deadline-aman", icon: "check-circle", text: "Selesai" };
  }

  if (!deadlineStr) {
    return { badgeClass: "badge-deadline-aman", icon: "clock", text: "Tanpa Deadline" };
  }

  const todayStr = getOffsetDate(0);
  const tomorrowStr = getOffsetDate(1);

  if (deadlineStr < todayStr) {
    return { badgeClass: "badge-deadline-terlambat", icon: "alert-triangle", text: "🔴 Terlambat" };
  } else if (deadlineStr === todayStr) {
    return { badgeClass: "badge-deadline-hari-ini", icon: "flame", text: "🟠 Hari Ini" };
  } else if (deadlineStr === tomorrowStr) {
    return { badgeClass: "badge-deadline-besok", icon: "clock", text: "🟡 Besok" };
  } else {
    // Hitung selisih hari
    const d1 = new Date(todayStr);
    const d2 = new Date(deadlineStr);
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return { badgeClass: "badge-deadline-aman", icon: "calendar", text: `🟢 ${diffDays} hari lagi` };
  }
}

function formatDateIndo(dateStr) {
  if (!dateStr) return "-";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const monthIndex = parseInt(parts[1], 10) - 1;
      const year = parts[0];
      const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
      return `${day} ${months[monthIndex]} ${year}`;
    }
  } catch (e) {}
  return dateStr;
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function showLoading(isLoading) {
  AppState.isLoading = isLoading;
  const loader = document.getElementById("globalLoadingIndicator");
  if (loader) {
    loader.style.display = isLoading ? "block" : "none";
  }
}
