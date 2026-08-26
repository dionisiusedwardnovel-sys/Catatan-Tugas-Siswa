# 📚 TASKIFY — Sistem Manajemen Catatan Tugas Siswa

**TASKIFY** adalah aplikasi web modern, responsif, dan mudah digunakan yang dirancang khusus untuk membantu pelajar/siswa mencatat, mengatur, memantau tenggat waktu, dan menyelesaikan tugas sekolah secara efisien.

Aplikasi ini menggunakan arsitektur *serverless* berbasis **Google Apps Script** dan **Google Sheets** sebagai database gratis di cloud, serta frontend murni (**HTML5 + CSS3 + Vanilla JavaScript**) yang siap dideploy secara instan ke **Vercel**.

---

## 🌟 Fitur Utama

- **📊 Dashboard Siswa Interaktif**:
  - Statistik real-time: Total tugas, belum selesai, selesai, terlambat, deadline hari ini, deadline minggu ini.
  - *Progress bar* tingkat penyelesaian tugas dengan visual animasi.
  - Widget tugas prioritas tinggi dan tenggat waktu terdekat dengan aksi cepat selesai.
- **📝 Manajemen Tugas Komprehensif (CRUD)**:
  - Tambah, lihat detail, edit, dan hapus tugas dengan modal interaktif.
  - Status pengerjaan (*Belum Dikerjakan*, *Sedang Dikerjakan*, *Selesai*).
  - Tingkat prioritas berlabel warna (*Tinggi*, *Sedang*, *Rendah*).
  - Tampilan fleksibel: **Card View (Grid Modern)** dan **Table View (Tabel Responsif)**.
- **🔍 Pencarian & Filter Canggih**:
  - Pencarian instan berdasarkan judul tugas, mata pelajaran, guru pengampu, atau deskripsi.
  - Filter multi-kategori: Status, Mata Pelajaran, dan Prioritas.
  - Pengurutan (*Sorting*): Deadline terdekat, deadline terlama, tanggal dibuat, atau prioritas.
- **📅 Kalender Tugas Interaktif**:
  - Tampilan kalender bulanan dengan indikator titik berwarna untuk mendeteksi beban tugas di setiap tanggal.
  - Klik tanggal untuk melihat daftar tugas yang jatuh tempo pada hari tersebut.
- **📈 Statistik & Grafik Visual (Chart.js)**:
  - Diagram batang distribusi tugas per mata pelajaran.
  - Diagram donat persentase status penyelesaian dan keterlambatan tugas.
- **🗃️ Riwayat & Arsip Tugas**:
  - Catatan riwayat seluruh tugas yang telah diselesaikan.
  - Fitur ekspor data ke format **CSV** dan **JSON**, serta impor pemulihan data.
- **🔔 Sistem Notifikasi & Indikator Urgensi**:
  - *Toast notifications* interaktif untuk setiap operasi sistem.
  - Indikator visual tenggat waktu: 🔴 Terlambat, 🟠 Hari ini, 🟡 Besok, 🟢 Masih aman.
- **🌓 Mode Gelap / Terang (Dark/Light Mode)**:
  - Tersimpan otomatis di *LocalStorage* pengguna.
- **📱 Desain Responsif & Mobile-First**:
  - Desktop: Sidebar navigasi elegan.
  - Mobile: Bottom Navigation Bar + Tombol Aksi Melayang (*Floating Action Button*).

---

## 🏗️ Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────┐
│                         PENGGUNA                            │
│                  (Smartphone / Laptop)                      │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (VERCEL)                        │
│                 HTML5 + CSS3 + Vanilla JS                   │
│     (LocalStorage Cache + Offline Fallback Support)         │
└──────────────────────────────┬──────────────────────────────┘
                               │ fetch() API (JSON)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│             GOOGLE APPS SCRIPT WEB APP                      │
│             (doGet & doPost REST Handlers)                  │
└──────────────────────────────┬──────────────────────────────┘
                               │ Google Sheets API
                               ▼
┌─────────────────────────────────────────────────────────────┐
│             DATABASE: GOOGLE SPREADSHEET                    │
│             Sheet "TUGAS" di Google Drive                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 Struktur Folder Project

```
taskify/
│
├── index.html                  # Antarmuka utama aplikasi
├── style.css                   # Desain modern, responsif, dark/light theme
├── script.js                   # State management, logika interaktif & API client
├── vercel.json                 # Konfigurasi deployment static Vercel
├── README.md                   # Panduan instalasi dan penggunaan
│
└── google-apps-script/
    └── Code.gs                 # Backend API Google Apps Script (CRUD)
```

---

## 🚀 Panduan Setup Langkah Demi Langkah

### LANGKAH 1: Menyiapkan Google Spreadsheet Database

1. Buka [Google Sheets](https://sheets.new) di peramban Anda.
2. Beri nama spreadsheet: `TASKIFY_DATABASE`.
3. Salin **Spreadsheet ID** dari URL browser Anda:
   - Format URL: `https://docs.google.com/spreadsheets/d/`**`[SPREADSHEET_ID_ANDA]`**`/edit`
   - Contoh ID: `1BxiMVs0XRX5nZyh8Uzi1j...`

---

### LANGKAH 2: Memasang Google Apps Script Backend

1. Pada Google Spreadsheet yang sudah dibuat, klik menu **Extensions** (Ekstensi) > **Apps Script**.
2. Hapus semua kode bawaan di editor `Code.gs`.
3. Buka file `google-apps-script/Code.gs` dari project ini, lalu **salin dan tempel** seluruh isinya ke editor Google Apps Script.
4. Pada baris ke-10, ganti nilai `SPREADSHEET_ID`:
   ```javascript
   const SPREADSHEET_ID = "MASUKKAN_SPREADSHEET_ID_ANDA_DI_SINI";
   ```
5. Simpan proyek dengan menekan tombol **Ctrl + S** (atau ikon disket 💾).

---

### LANGKAH 3: Melakukan Deploy Web App Google Apps Script

1. Di pojok kanan atas editor Apps Script, klik tombol **Deploy** (Terapkan) > **New deployment** (Penerapan baru).
2. Klik ikon gerigi ⚙️ di sebelah *Select type*, lalu pilih **Web app**.
3. Isi konfigurasi sebagai berikut:
   - **Description**: `TASKIFY API v1`
   - **Execute as**: **Me (email akun Google Anda)**
   - **Who has access**: **Anyone** *(Penting: pilih Anyone agar frontend Vercel dapat membaca dan menulis data tanpa kendala CORS)*
4. Klik **Deploy**.
5. Jika diminta verifikasi izin (*Authorization*):
   - Klik **Authorize access**.
   - Pilih akun Google Anda.
   - Klik **Advanced** (Lanjutan) > **Go to Taskify API (unsafe)**.
   - Klik **Allow**.
6. Salin **Web App URL** yang dihasilkan (format: `https://script.google.com/macros/s/.../exec`).

---

### LANGKAH 4: Menghubungkan Backend ke Frontend

Anda dapat menghubungkan API URL dengan 2 cara:

#### Cara A: Langsung melalui UI Aplikasi (Paling Mudah)
1. Buka aplikasi TASKIFY di browser.
2. Klik ikon gerigi ⚙️ (**Pengaturan API**) di sidebar atau klik banner **"Hubungkan Google Sheet"**.
3. Tempel URL Web App Google Apps Script Anda pada kolom input.
4. Klik tombol **Uji Koneksi**, lalu klik **Simpan Konfigurasi**. Data akan otomatis tersinkronisasi!

#### Cara B: Mengubah Kode `script.js`
1. Buka file `script.js`.
2. Ganti baris konfigurasi:
   ```javascript
   const CONFIG = {
     API_URL: "https://script.google.com/macros/s/.../exec",
     ...
   };
   ```

---

## 🌐 Panduan Deployment ke Vercel

Frontend TASKIFY dibuat dengan standar HTML5 murni tanpa build tool yang rumit, sehingga dapat langsung dideploy ke Vercel dalam hitungan detik.

### Metode A: Melalui Vercel Dashboard (Drag & Drop / CLI)

1. Buat akun di [Vercel](https://vercel.com).
2. Pada dashboard Vercel, klik **Add New...** > **Project**.
3. Anda dapat menggunakan **Vercel CLI**:
   ```bash
   npm i -g vercel
   cd taskify
   vercel
   ```
4. Atau kompres folder proyek menjadi `.zip`, lalu unggah langsung melalui dashboard Vercel.
5. Vercel akan otomatis membaca `vercel.json` dan aplikasi Anda langsung aktif di domain `https://nama-proyek.vercel.app`.

---

### Metode B: Melalui GitHub Repository

1. Buat repository baru di [GitHub](https://github.com/new) (contoh: `taskify-siswa`).
2. Unggah file project ke repository tersebut:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: TASKIFY Web App"
   git branch -M main
   git remote add origin https://github.com/USERNAME/taskify-siswa.git
   git push -u origin main
   ```
3. Buka [Vercel Dashboard](https://vercel.com), klik **Add New** > **Project**.
4. Pilih repositori GitHub `taskify-siswa`, lalu klik **Import**.
5. Klik **Deploy** tanpa perlu mengubah pengaturan build.
6. Selesai! Aplikasi Anda siap digunakan oleh siswa di mana saja.

---

## 📡 Dokumentasi Endpoint Google Apps Script API

Semua request menghasilkan format JSON standar:

```json
{
  "success": true,
  "message": "Deskripsi status operasi",
  "data": { ... }
}
```

| Action | HTTP Method | Parameter / Body | Keterangan |
|---|---|---|---|
| `getTasks` | `GET` | `?action=getTasks` | Mengambil seluruh daftar tugas dari Google Sheets |
| `getTask` | `GET` | `?action=getTask&id=TSK-001` | Mengambil satu tugas berdasarkan ID |
| `createTask` | `POST` | `{ "action": "createTask", "data": { ... } }` | Membuat tugas baru dengan ID otomatis (`TSK-001`) |
| `updateTask` | `POST` | `{ "action": "updateTask", "data": { ... } }` | Memperbarui data tugas yang ada |
| `deleteTask` | `POST` | `{ "action": "deleteTask", "id": "TSK-001" }` | Menghapus baris tugas dari spreadsheet |
| `completeTask` | `POST` | `{ "action": "completeTask", "id": "TSK-001" }` | Menandai tugas selesai dan mengisi tanggal selesai |

---

## 🛡️ Keamanan & Validasi

1. **Validasi Frontend & Sanitasi Input**: Seluruh form memvalidasi kelengkapan data wajib (*Judul* dan *Deadline*) sebelum diproses. Semua karakter HTML disanitasi (`escapeHtml`) untuk mencegah serangan XSS.
2. **Offline First**: Bila koneksi jaringan terputus atau Google Apps Script sedang tidak dapat diakses, aplikasi tetap berjalan mulus menggunakan *LocalStorage cache* tanpa kehilangan data pengerjaan siswa.
3. **Konfirmasi Tindakan Kritis**: Penghapusan tugas dilindungi dengan modal dialog konfirmasi untuk mencegah hilangnya catatan tugas secara tidak sengaja.

---

*Dibuat dengan ❤️ untuk seluruh siswa dan pelajar Indonesia agar lebih produktif, teratur, dan sukses dalam belajar!*
