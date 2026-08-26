/**
 * =========================================================================
 * TASKIFY — Google Apps Script Backend API
 * Sistem Manajemen Catatan Tugas Siswa
 * Database: Google Sheets
 * =========================================================================
 */

// KONFIGURASI UTAMA
// Ganti SPREADSHEET_ID dengan ID Google Spreadsheet Anda
const SPREADSHEET_ID = "GANTI_DENGAN_SPREADSHEET_ID";
const SHEET_NAME = "TUGAS";

// Definisi Header Tabel
const HEADERS = [
  "ID",
  "JUDUL",
  "MATA_PELAJARAN",
  "DESKRIPSI",
  "GURU",
  "TANGGAL_DIBERIKAN",
  "DEADLINE",
  "PRIORITAS",
  "STATUS",
  "TANGGAL_SELESAI",
  "CATATAN",
  "CREATED_AT",
  "UPDATED_AT"
];

/**
 * Handler HTTP GET Request
 */
function doGet(e) {
  try {
    const params = e ? e.parameter : {};
    const action = params.action || "getTasks";

    // Inisialisasi sheet jika diperlukan
    const sheet = getOrInitSheet();

    let result;

    switch (action) {
      case "getTasks":
        result = getTasks(sheet);
        break;

      case "getTask":
        if (!params.id) {
          return createResponse(false, "Parameter 'id' wajib disertakan.", null);
        }
        result = getTask(sheet, params.id);
        break;

      case "init":
        initializeSheet(sheet);
        result = { success: true, message: "Database TASKIFY berhasil diinisialisasi.", data: null };
        break;

      default:
        result = { success: false, message: `Action '${action}' tidak dikenali.`, data: null };
    }

    return createResponse(result.success, result.message, result.data);

  } catch (error) {
    Logger.log("Error in doGet: " + error.toString());
    return createResponse(false, "Server Error (GET): " + error.message, null);
  }
}

/**
 * Handler HTTP POST Request
 */
function doPost(e) {
  try {
    let payload = {};

    // Coba parsing JSON dari postData
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (err) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    const action = payload.action || (e && e.parameter && e.parameter.action) || "";
    const sheet = getOrInitSheet();

    let result;

    switch (action) {
      case "createTask":
        result = createTask(sheet, payload.data || payload);
        break;

      case "updateTask":
        result = updateTask(sheet, payload.data || payload);
        break;

      case "deleteTask":
        const deleteId = payload.id || (payload.data && payload.data.id);
        if (!deleteId) {
          return createResponse(false, "ID tugas wajib disertakan untuk menghapus.", null);
        }
        result = deleteTask(sheet, deleteId);
        break;

      case "completeTask":
        const completeId = payload.id || (payload.data && payload.data.id);
        if (!completeId) {
          return createResponse(false, "ID tugas wajib disertakan untuk menyelesaikan.", null);
        }
        result = completeTask(sheet, completeId);
        break;

      default:
        result = { success: false, message: `Action '${action}' tidak dikenali pada POST request.`, data: null };
    }

    return createResponse(result.success, result.message, result.data);

  } catch (error) {
    Logger.log("Error in doPost: " + error.toString());
    return createResponse(false, "Server Error (POST): " + error.message, null);
  }
}

/**
 * Mengambil atau menginisialisasi Spreadsheet Sheet
 */
function getOrInitSheet() {
  let spreadsheet;
  if (SPREADSHEET_ID && SPREADSHEET_ID !== "GANTI_DENGAN_SPREADSHEET_ID") {
    spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  } else {
    spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    if (!spreadsheet) {
      throw new Error("Spreadsheet ID belum dikonfigurasi. Silakan isi variabel SPREADSHEET_ID.");
    }
  }

  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
    initializeSheet(sheet);
  } else if (sheet.getLastRow() === 0) {
    initializeSheet(sheet);
  }

  return sheet;
}

/**
 * Inisialisasi Header pada Sheet
 */
function initializeSheet(sheet) {
  sheet.clear();
  sheet.appendRow(HEADERS);

  // Styling Header
  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  headerRange.setBackground("#4F46E5");
  headerRange.setFontColor("#FFFFFF");
  headerRange.setFontWeight("bold");
  headerRange.setHorizontalAlignment("center");
  sheet.setFrozenRows(1);
}

/**
 * Format helper tanggal ISO ke format YYYY-MM-DD
 */
function formatDate(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || "GMT+7", "yyyy-MM-dd");
  }
  return String(val);
}

/**
 * Mengambil semua data tugas dari Sheet
 */
function getTasks(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: true, message: "Belum ada data tugas.", data: [] };
  }

  const dataRange = sheet.getRange(2, 1, lastRow - 1, HEADERS.length);
  const rows = dataRange.getValues();

  const tasks = rows.map(row => {
    return {
      id: String(row[0] || ""),
      judul: String(row[1] || ""),
      mataPelajaran: String(row[2] || ""),
      deskripsi: String(row[3] || ""),
      guru: String(row[4] || ""),
      tanggalDiberikan: formatDate(row[5]),
      deadline: formatDate(row[6]),
      prioritas: String(row[7] || "Sedang"),
      status: String(row[8] || "Belum Dikerjakan"),
      tanggalSelesai: formatDate(row[9]),
      catatan: String(row[10] || ""),
      createdAt: String(row[11] || ""),
      updatedAt: String(row[12] || "")
    };
  });

  return { success: true, message: "Berhasil mengambil data tugas.", data: tasks };
}

/**
 * Mengambil satu tugas berdasarkan ID
 */
function getTask(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: false, message: `Tugas dengan ID '${id}' tidak ditemukan.`, data: null };
  }

  const dataRange = sheet.getRange(2, 1, lastRow - 1, HEADERS.length);
  const rows = dataRange.getValues();

  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) {
      const task = {
        id: String(rows[i][0]),
        judul: String(rows[i][1]),
        mataPelajaran: String(rows[i][2]),
        deskripsi: String(rows[i][3]),
        guru: String(rows[i][4]),
        tanggalDiberikan: formatDate(rows[i][5]),
        deadline: formatDate(rows[i][6]),
        prioritas: String(rows[i][7]),
        status: String(rows[i][8]),
        tanggalSelesai: formatDate(rows[i][9]),
        catatan: String(rows[i][10]),
        createdAt: String(rows[i][11]),
        updatedAt: String(rows[i][12])
      };
      return { success: true, message: "Tugas ditemukan.", data: task };
    }
  }

  return { success: false, message: `Tugas dengan ID '${id}' tidak ditemukan.`, data: null };
}

/**
 * Generate Auto-Increment ID (TSK-001, TSK-002, ...)
 */
function generateId(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return "TSK-001";
  }

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  let maxNumber = 0;

  ids.forEach(id => {
    if (id && String(id).startsWith("TSK-")) {
      const numPart = parseInt(String(id).replace("TSK-", ""), 10);
      if (!isNaN(numPart) && numPart > maxNumber) {
        maxNumber = numPart;
      }
    }
  });

  const nextNum = maxNumber + 1;
  const formattedNum = ("000" + nextNum).slice(-3);
  return `TSK-${formattedNum}`;
}

/**
 * Menambah tugas baru
 */
function createTask(sheet, data) {
  if (!data || !data.judul || !data.deadline) {
    return { success: false, message: "Field 'judul' dan 'deadline' wajib diisi.", data: null };
  }

  const now = new Date().toISOString();
  const newId = generateId(sheet);

  const newRow = [
    newId,
    data.judul || "",
    data.mataPelajaran || "Umum",
    data.deskripsi || "",
    data.guru || "-",
    data.tanggalDiberikan || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "yyyy-MM-dd"),
    data.deadline || "",
    data.prioritas || "Sedang",
    data.status || "Belum Dikerjakan",
    data.status === "Selesai" ? (data.tanggalSelesai || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "yyyy-MM-dd")) : "",
    data.catatan || "",
    now,
    now
  ];

  sheet.appendRow(newRow);

  const createdTask = {
    id: newId,
    judul: newRow[1],
    mataPelajaran: newRow[2],
    deskripsi: newRow[3],
    guru: newRow[4],
    tanggalDiberikan: newRow[5],
    deadline: newRow[6],
    prioritas: newRow[7],
    status: newRow[8],
    tanggalSelesai: newRow[9],
    catatan: newRow[10],
    createdAt: newRow[11],
    updatedAt: newRow[12]
  };

  return { success: true, message: `Tugas ${newId} berhasil ditambahkan!`, data: createdTask };
}

/**
 * Mengupdate data tugas
 */
function updateTask(sheet, data) {
  if (!data || !data.id) {
    return { success: false, message: "ID tugas wajib disertakan untuk update.", data: null };
  }

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: false, message: "Database masih kosong.", data: null };
  }

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  let targetRowIndex = -1;

  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i]) === String(data.id)) {
      targetRowIndex = i + 2; // offset header
      break;
    }
  }

  if (targetRowIndex === -1) {
    return { success: false, message: `Tugas dengan ID '${data.id}' tidak ditemukan.`, data: null };
  }

  const existingRow = sheet.getRange(targetRowIndex, 1, 1, HEADERS.length).getValues()[0];
  const now = new Date().toISOString();

  let tanggalSelesai = data.tanggalSelesai !== undefined ? data.tanggalSelesai : existingRow[9];
  if (data.status === "Selesai" && !tanggalSelesai) {
    tanggalSelesai = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "yyyy-MM-dd");
  } else if (data.status && data.status !== "Selesai") {
    tanggalSelesai = "";
  }

  const updatedRow = [
    data.id,
    data.judul !== undefined ? data.judul : existingRow[1],
    data.mataPelajaran !== undefined ? data.mataPelajaran : existingRow[2],
    data.deskripsi !== undefined ? data.deskripsi : existingRow[3],
    data.guru !== undefined ? data.guru : existingRow[4],
    data.tanggalDiberikan !== undefined ? data.tanggalDiberikan : existingRow[5],
    data.deadline !== undefined ? data.deadline : existingRow[6],
    data.prioritas !== undefined ? data.prioritas : existingRow[7],
    data.status !== undefined ? data.status : existingRow[8],
    tanggalSelesai,
    data.catatan !== undefined ? data.catatan : existingRow[10],
    existingRow[11] || now,
    now
  ];

  sheet.getRange(targetRowIndex, 1, 1, HEADERS.length).setValues([updatedRow]);

  const updatedTask = {
    id: updatedRow[0],
    judul: updatedRow[1],
    mataPelajaran: updatedRow[2],
    deskripsi: updatedRow[3],
    guru: updatedRow[4],
    tanggalDiberikan: formatDate(updatedRow[5]),
    deadline: formatDate(updatedRow[6]),
    prioritas: updatedRow[7],
    status: updatedRow[8],
    tanggalSelesai: formatDate(updatedRow[9]),
    catatan: updatedRow[10],
    createdAt: updatedRow[11],
    updatedAt: updatedRow[12]
  };

  return { success: true, message: `Tugas ${data.id} berhasil diperbarui!`, data: updatedTask };
}

/**
 * Menghapus tugas berdasarkan ID
 */
function deleteTask(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: false, message: "Database kosong.", data: null };
  }

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  let targetRowIndex = -1;

  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i]) === String(id)) {
      targetRowIndex = i + 2;
      break;
    }
  }

  if (targetRowIndex === -1) {
    return { success: false, message: `Tugas dengan ID '${id}' tidak ditemukan.`, data: null };
  }

  sheet.deleteRow(targetRowIndex);
  return { success: true, message: `Tugas ${id} berhasil dihapus dari database.`, data: { id: id } };
}

/**
 * Menandai tugas sebagai selesai
 */
function completeTask(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: false, message: "Database kosong.", data: null };
  }

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  let targetRowIndex = -1;

  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i]) === String(id)) {
      targetRowIndex = i + 2;
      break;
    }
  }

  if (targetRowIndex === -1) {
    return { success: false, message: `Tugas dengan ID '${id}' tidak ditemukan.`, data: null };
  }

  const nowIso = new Date().toISOString();
  const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "yyyy-MM-dd");

  // Kolom STATUS = index 9 (kolom I), TANGGAL_SELESAI = index 10 (kolom J), UPDATED_AT = index 13 (kolom M)
  sheet.getRange(targetRowIndex, 9).setValue("Selesai");
  sheet.getRange(targetRowIndex, 10).setValue(todayStr);
  sheet.getRange(targetRowIndex, 13).setValue(nowIso);

  return { success: true, message: `Tugas ${id} berhasil ditandai selesai!`, data: { id: id, status: "Selesai", tanggalSelesai: todayStr } };
}

/**
 * Helper pembuat JSON Response yang seragam dengan CORS Header
 */
function createResponse(success, message, data) {
  const payload = {
    success: Boolean(success),
    message: message || (success ? "Operasi berhasil" : "Terjadi kesalahan"),
    data: data !== undefined ? data : null
  };

  const output = ContentService.createTextOutput(JSON.stringify(payload));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
