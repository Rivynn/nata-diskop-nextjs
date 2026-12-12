# 📱 Dokumentasi API Resmi — Role Peserta (`NataTa Mobile`)

Dokumen ini adalah panduan lengkap integrasi backend **Nata DISKOP Banjarbaru** khusus untuk aplikasi mobile **NataTa (Peserta)** — mencakup **Autentikasi & Registrasi Peserta**, **Katalog & Pendaftaran Pelatihan**, **Dashboard**, **Presensi (QR & Face Recognition)**, **Tugas & Upload Berkas**, **Nilai & Sertifikat**, **Evaluasi**, **Kuis & Arena Sketsa Real-Time (LiveKit DataChannel)**, hingga **Pengumuman, Notifikasi, Profil, dan Ruang Chat**.

> **Catatan Penting untuk Developer Mobile:**
> Semua endpoint terautentikasi pada server ini **sudah mendukung `Authorization: Bearer <token>`** secara native di [`getAuthenticatedSession()`](src/libs/auth-session.ts) (selain HTTP-only cookie untuk web). Anda cukup menyimpan `data.token` dari response `POST /api/auth/login` lalu mengirimkannya di header setiap request.

---

## Daftar Isi

1. [Konfigurasi Dasar & Cara Pemanggilan API](#1-konfigurasi-dasar--cara-pemanggilan-api)
2. [Autentikasi, Login & Registrasi Khusus Peserta](#2-autentikasi-login--registrasi-khusus-peserta)
3. [Wilayah Indonesia (Pendukung Form Registrasi/Profil)](#3-wilayah-indonesia-pendukung-form-registrasiprofil)
4. [Dashboard, Statistik & Katalog Pelatihan](#4-dashboard-statistik--katalog-pelatihan)
5. [Pelatihan Saya, Workspace Belajar & Materi](#5-pelatihan-saya-workspace-belajar--materi)
6. [Presensi Kehadiran (Kode QR & Face Recognition)](#6-presensi-kehadiran-kode-qr--face-recognition)
7. [Tugas Pelatihan, Upload Berkas & Komentar](#7-tugas-pelatihan-upload-berkas--komentar)
8. [Nilai, Evaluasi Pelatih, Survei Pascapelatihan & Sertifikat](#8-nilai-evaluasi-pelatih-survei-pascapelatihan--sertifikat)
9. [Kuis Interaktif & Arena Sketsa Real-Time (LiveKit DataChannel)](#9-kuis-interaktif--arena-sketsa-real-time-livekit-datachannel)
10. [Profil Peserta, Dokumen, Keamanan & Pengumuman/Notifikasi/Chat](#10-profil-peserta-dokumen-keamanan--pengumumannotifikasichat)
11. [Contoh Helper Client untuk Mobile (TypeScript / React Native)](#11-contoh-helper-client-untuk-mobile-typescript--react-native)

---

## 1. Konfigurasi Dasar & Cara Pemanggilan API

### Base URL & Headers Standar

- **Base URL Development:** `http://<IP-LOKAL-SERVER>:3000` (untuk emulator/HP fisik di Wi-Fi yang sama, jangan pakai `localhost`)
- **Base URL Production:** `https://<domain-anda>`

Header wajib untuk request terautentikasi:

```http
Authorization: Bearer <JWT_TOKEN_DARI_LOGIN>
Accept: application/json
Content-Type: application/json
```

_(Untuk endpoint upload `multipart/form-data`, biarkan HTTP client otomatis mengisi `Content-Type` dengan boundary-nya)._

### Format Response Umum

Sebagian besar endpoint mengembalikan struktur JSON konsisten:

```json
{
  "success": true,
  "message": "Pesan status (opsional)",
  "data": { ... }
}
```

Jika gagal (`400`, `401`, `403`, `404`, `409`, `500`):

```json
{
  "success": false,
  "message": "Penjelasan error yang dapat langsung ditampilkan ke UI",
  "fieldErrors": { "fieldName": "Pesan validasi per field (opsional)" }
}
```

### Kode Status Penting

- `200` / `201`: Berhasil.
- `400`: Validasi payload gagal / format tidak sesuai (`fieldErrors` atau `errors` mungkin tersedia).
- `401`: Token JWT tidak ada, kedaluwarsa, atau sesi telah dicabut → arahkan user kembali ke layar Login.
- `403`: Akun belum terverifikasi/terdaftar di pelatihan tersebut, atau arena terkunci.
- `404`: Pelatihan, tugas, kuis, atau room tidak ditemukan.
- `409`: Konflik data (mis. username/email/NIK sudah terdaftar saat registrasi).

---

## 2. Autentikasi, Login & Registrasi Khusus Peserta

### A. Cek Ketersediaan Username (Live Validation)

- **Endpoint:** `GET /api/auth/check-username?username=budi.santoso`
- **Auth:** Publik (tanpa token)
- **Aturan:** Minimal 4 karakter, hanya huruf kecil `a-z`, angka `0-9`, titik `.`, atau underscore `_`.
- **Output (`200`):**

```json
{
  "success": true,
  "available": true,
  "message": "Username tersedia"
}
```

---

### B. Registrasi Akun Khusus Peserta

- **Endpoint:** `POST /api/auth/register-participant`
- **Auth:** Publik (tanpa token)
- **Catatan Penting Validasi Server:**

  1. `account.phone`: **WAJIB diawali angka `8` dan berisi 10–12 digit** (contoh `"81234567890"` tanpa `0` dan tanpa `+62`; server otomatis menormalkannya menjadi `"081234567890"`).
  2. `personal.nik`: **WAJIB 16 digit angka**.
  3. `account.password`: **Minimal 8 karakter**, dan harus sama persis dengan `account.passwordConfirmation`.
  4. `purpose.motivation`: **Minimal 20 karakter**.
  5. Role `PARTICIPANT` otomatis dipasangkan ke user baru dengan `verificationStatus: "PENDING"` dan kode peserta `PST-YYYY-XXXXXX`.

- **Body Request (`application/json`):**

```json
{
  "account": {
    "username": "budi.santoso",
    "email": "budi@example.com",
    "phone": "81234567890",
    "password": "PasswordKuat123!",
    "passwordConfirmation": "PasswordKuat123!"
  },
  "personal": {
    "nik": "6372011203990001",
    "fullName": "Budi Santoso",
    "birthPlace": "Banjarbaru",
    "birthDate": "1999-03-12",
    "gender": "Laki-laki"
  },
  "profile": {
    "provinceCode": "63",
    "regencyCode": "6372",
    "districtCode": "637204",
    "villageCode": "6372041001",
    "fullAddress": "Jl. A. Yani Km 33, Loktabat Selatan",
    "postalCode": "70712",
    "education": "S1",
    "institution": "Universitas Lambung Mangkurat",
    "major": "Manajemen",
    "graduationYear": "2022",
    "employmentStatus": "Wirausaha",
    "companyName": "",
    "position": "",
    "businessName": "Kopi Nata Banjarbaru",
    "businessField": "Kuliner"
  },
  "purpose": {
    "interest": "Pemasaran Digital & UMKM",
    "purpose": "Meningkatkan kapasitas usaha dan sertifikasi kompetensi",
    "motivation": "Saya ingin memperdalam pemasaran digital agar omzet usaha kuliner UMKM saya meningkat."
  }
}
```

- **Field Wajib vs Opsional:**
  - **Wajib:** `account.username`, `account.email`, `account.phone`, `account.password`, `account.passwordConfirmation`, `personal.nik`, `personal.fullName`, `personal.birthPlace`, `personal.gender`, `purpose.interest`, `purpose.purpose`, `purpose.motivation`.
  - **Opsional:** `personal.birthDate`, seluruh field di `profile.*`.
- **Output Sukses (`201`):**

```json
{
  "success": true,
  "message": "Registrasi peserta berhasil! Silakan masuk dengan akun Anda.",
  "redirectTo": "/auth/login",
  "data": {
    "id": "cm...",
    "publicId": "...",
    "username": "budi.santoso",
    "email": "budi@example.com",
    "fullName": "Budi Santoso",
    "participantCode": "PST-2026-A1B2C3",
    "verificationStatus": "PENDING"
  }
}
```

---

### C. Login Peserta (Mendapatkan JWT Token)

- **Endpoint:** `POST /api/auth/login`
- **Auth:** Publik
- **Body Request (`application/json`):**

```json
{
  "identifier": "budi.santoso",
  "password": "PasswordKuat123!"
}
```

_(Field `identifier` menerima **Email**, **Username**, atau **NIP**; `password` minimal 6 karakter)._

- **Output Sukses (`200`):**

```json
{
  "success": true,
  "status": "success",
  "message": "Autentikasi berhasil. Selamat datang kembali.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "roles": ["PARTICIPANT"],
    "redirectTo": "/participant"
  }
}
```

> **Cara Pakai di Mobile (NataTa):**
> Pastikan `data.roles` mengandung `PARTICIPANT` / `PESERTA` (atau `redirectTo === "/participant"`). Jika akun yang login bukan role peserta (mis. Pelatih/Admin), arahkan pengguna untuk menggunakan **NataTih** atau panel sesuai perannya.

---

### D. Profil Ringkas Pengguna Login

- **Endpoint:** `GET /api/auth/me`
- **Auth:** Wajib Bearer Token
- **Output (`200`):**

```json
{
  "success": true,
  "data": {
    "id": "cm...",
    "fullName": "Budi Santoso",
    "email": "budi@example.com",
    "avatarUrl": "/api/uploads/avatars/...",
    "phoneNumber": "081234567890",
    "role": "PARTICIPANT",
    "panel": "PARTICIPANT",
    "roleLabel": "PARTICIPANT"
  }
}
```

### E. Lupa Password & Logout

- **Lupa Password:** `POST /api/auth/forgot-password` → Body: `{ "email": "budi@example.com" }` → Output: `{ "success": true, "message": "..." }`
- **Logout:** `POST /api/auth/logout` → Hapus token JWT dari penyimpanan lokal aplikasi mobile setelah memanggil endpoint ini.

---

## 3. Wilayah Indonesia (Pendukung Form Registrasi/Profil)

Semua endpoint wilayah bersifat **publik** (tanpa token):

- `GET /api/regions/provinces`
- `GET /api/regions/regencies/{provinceCode}` (contoh `/api/regions/regencies/63`)
- `GET /api/regions/districts/{regencyCode}` (contoh `/api/regions/districts/6372`)
- `GET /api/regions/villages/{districtCode}` (contoh `/api/regions/villages/637204`)

---

## 4. Dashboard, Statistik & Katalog Pelatihan

### A. Dashboard Utama Peserta

- **Endpoint:** `GET /api/participant/dashboard`
- **Auth:** Wajib Bearer Token
- **Output (`200`):** Mengembalikan ringkasan KPI dashboard peserta (`currentUserId` dan `data` berisi statistik pelatihan aktif, progres kelulusan, tugas tertunda, jadwal terdekat, dan pendaftaran terbaru).

### B. Statistik Akun Peserta

- **Endpoint:** `GET /api/participant/stats`
- **Auth:** Wajib Bearer Token
- **Output (`200`):** `{ "success": true, "data": { ... } }`

### C. Katalog Pelatihan Publik (Guest / Pre-Login)

- **Endpoint:** `GET /api/public/trainings`
- **Query Params Opsional:** `search`, `category`, `mode`, `level`, `status`, `certificateOnly=true|false`
- **Output (`200`):** `{ "success": true, "data": [ ... ] }`

### D. Katalog Pelatihan Peserta (Dengan Status Daftar & Bookmark Saya)

- **Endpoint:** `GET /api/participant/catalog`
- **Auth:** Wajib Bearer Token
- **Output (`200`):** `{ "success": true, "message": "...", "data": [ ... ] }`

### E. Daftar & Batal Daftar Pelatihan

1. **Daftar dari Katalog Peserta:** `POST /api/participant/trainings/{id}/enroll` (tanpa body wajib; `{id}` menerima `id`, `publicId`, atau `slug` pelatihan).
2. **Cek Konteks / Daftar via Slug Publik:**
   - `GET /api/public/trainings/{slug}/register` (cek prasyarat & status kuota)
   - `POST /api/public/trainings/{slug}/register` (butuh Bearer Token peserta untuk submit pendaftaran)
3. **Daftar Status Pengajuan Saya:** `GET /api/participant/registrations`
4. **Batalkan Pengajuan Pendaftaran:** `PATCH /api/participant/registrations/{registrationId}/cancel`

### F. Pelatihan Tersimpan (Bookmark)

- **List Bookmark:** `GET /api/participant/bookmarks`
- **Simpan Bookmark:** `POST /api/participant/bookmarks` → Body: `{ "trainingId": "cm..." }`
- **Hapus Bookmark:** `DELETE /api/participant/bookmarks/{trainingId}`

---

## 5. Pelatihan Saya, Workspace Belajar & Materi

- **Daftar Pelatihan yang Diikuti:** `GET /api/participant/trainings`
- **Detail Pelatihan Peserta:** `GET /api/participant/trainings/{id}`
- **Workspace Pembelajaran (Materi, Sesi/Jadwal, Ringkasan Progres):** `GET /api/participant/trainings/{id}/learning`
- **Riwayat Pelatihan Selesai:** `GET /api/participant/history`

---

## 6. Presensi Kehadiran (Kode QR & Face Recognition)

### A. Registrasi / Pengelolaan Biometrik Wajah Peserta (Dalam Profil)

Peserta dapat mendaftarkan wajah sekali (atau mendaftar ulang/menghapus) sebagai fitur opsional untuk presensi wajah.

1. **Cek Status Wajah Terdaftar:** `GET /api/participant/face-biometric`
   - **Output:** `{ "success": true, "data": { "registered": true|false, "samplesCount": 3, ... } }`
2. **Daftarkan / Perbarui Wajah:** `POST /api/participant/face-biometric`
   - **Body Request (`application/json`):**
   ```json
   {
     "descriptors": [[0.12, -0.04, "... 128 angka float ..."]],
     "poseLabels": ["Depan", "Serong Kiri", "Serong Kanan"]
   }
   ```
3. **Hapus Data Biometrik Wajah:** `DELETE /api/participant/face-biometric`

### B. Status & Check-in Presensi Harian Sesi Pelatihan

1. **Ambil Status Sesi & Kehadiran Saya:**
   - `GET /api/participant/trainings/{id}/learning/attendance`
   - **Output:** Daftar sesi hari ini/seluruh sesi, apakah sesi sedang dibuka oleh pelatih (`OPEN`), dan status kehadiran peserta (`PRESENT`, `ABSENT`, dll.).
2. **Check-in via Scan QR / Kode Presensi:**
   - `POST /api/participant/trainings/{id}/learning/attendance`
   - **Body Request:**
   ```json
   {
     "code": "ATT-XYZ123"
   }
   ```
   - _(Tip untuk Scanner QR Mobile: Saat user scan QR pada poster/layar pelatih, ekstrak kode atau parameter dari URL QR lalu kirim ke endpoint ini)._
3. **Check-in via Face Recognition:**
   - `POST /api/participant/trainings/{id}/learning/attendance/face`
   - **Body Request:**
   ```json
   {
     "descriptors": [[0.11, -0.05, "... 128 float ..."]],
     "photoBase64": "data:image/jpeg;base64,..."
   }
   ```
   _(Server menerima `descriptors` maupun `descriptor` tunggal; `photoBase64` / `imageBase64` / `selfieBase64` opsional sebagai foto fallback/bukti)._

---

## 7. Tugas Pelatihan, Upload Berkas & Komentar

### A. Daftar Semua Tugas dalam Pelatihan

- **Endpoint:** `GET /api/participant/trainings/{id}/learning/tasks`
- **Output (`200`):** Informasi bobot tugas global, daftar tugas (`assignments`), status pengumpulan (`NOT_SUBMITTED`, `SUBMITTED`, `RETURNED`, `GRADED`), nilai, serta ringkasan progres.

### B. Detail Tugas & Riwayat Pengumpulan + Komentar

- **Endpoint:** `GET /api/participant/trainings/{id}/learning/tasks/{assignmentId}`
- **Output (`200`):** Detail soal tugas, tenggat waktu, bobot persentase, status kiriman peserta, catatan revisi pelatih (jika `RETURNED`), serta komentar kelas & komentar pribadi.

### C. Langkah 1 — Upload File Jawaban Tugas (Gambar / PDF / Dokumen)

- **Endpoint:** `POST /api/assignments/upload`
- **Content-Type:** `multipart/form-data`
- **Field Form:** `file` (maksimal **5 MB**; ekstensi didukung: `.png`, `.jpg`, `.jpeg`, `.webp`, `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.ppt`, `.pptx`, `.txt`, `.csv`)
- **Output (`201`):**

```json
{
  "success": true,
  "data": {
    "url": "/api/uploads/assignments/1765500000-abc123-laporan.pdf",
    "name": "laporan.pdf",
    "mime": "application/pdf",
    "size": 482910,
    "isImage": false
  }
}
```

### D. Langkah 2 — Submit / Kirim Jawaban Tugas

- **Endpoint:** `POST /api/participant/trainings/{id}/learning/tasks/{assignmentId}` _(atau `POST .../tasks` dengan menyertakan `"assignmentId"` di body)_
- **Body Request (`application/json`):**
  _(Minimal `notes` atau `fileUrl` harus terisi)_

```json
{
  "notes": "Berikut hasil praktik REST API dan dokumentasi endpoint.",
  "fileUrl": "/api/uploads/assignments/1765500000-abc123-laporan.pdf",
  "fileName": "laporan.pdf",
  "fileMime": "application/pdf",
  "fileSize": 482910
}
```

- **Batalkan Pengiriman Tugas (Sebelum Dinilai):**
  - `DELETE /api/participant/trainings/{id}/learning/tasks/{assignmentId}`

### E. Kirim Komentar Tugas (Kelas / Pribadi)

- **Endpoint:** `POST /api/participant/trainings/{id}/learning/tasks/{assignmentId}/comments`
- **Body Request:**

```json
{
  "scope": "PRIVATE",
  "content": "Permisi Pak/Bu, apakah revisi lampiran boleh dalam format PDF?"
}
```

_(Nilai `scope`: `"CLASS"` untuk komentar umum sekelas, `"PRIVATE"` untuk diskusi pribadi antara peserta dan pelatih/admin)._

---

## 8. Nilai, Evaluasi Pelatih, Survei Pascapelatihan & Sertifikat

### A. Nilai Akhir & Status Kelulusan Pelatihan

- **Endpoint:** `GET /api/participant/trainings/{id}/learning/assessments`
- **Output (`200`):** Rincian nilai tugas berbobot, nilai kuis evaluasi, nilai manual pelatih, nilai akhir, dan status kelulusan.

### B. Evaluasi Pelatih (Rating & Ulasan)

- **Ambil Daftar Pelatih & Evaluasi Saya:** `GET /api/participant/trainings/{id}/learning/evaluations`
- **Kirim Penilaian Pelatih:** `POST /api/participant/trainings/{id}/learning/evaluations`
  - **Body Request:**
  ```json
  {
    "trainerProfileId": "cm...",
    "rating": 5,
    "title": "Penyampaian sangat jelas dan aplikatif",
    "comment": "Studi kasus langsung membantu saya memahami materi dengan cepat."
  }
  ```

### C. Survei Pascapelatihan (Tracer Study)

- **Cek Sesi Survei Terbuka untuk Pelatihan:** `GET /api/participant/trainings/{id}/learning/post-training`
- **Submit Survei Pascapelatihan:** `POST /api/participant/trainings/{id}/learning/post-training`
  - **Body Request:**
  ```json
  {
    "sessionId": "cm...",
    "employmentStatus": "ENTREPRENEUR",
    "companyName": "Kopi Nata",
    "jobTitle": "Pemilik Usaha",
    "workSector": "Kuliner",
    "workLocation": "Banjarbaru",
    "startedWorkingAt": "2026-10-01",
    "hasObstacle": false,
    "obstacleCategory": null,
    "obstacleDescription": null,
    "supportNeeded": "Pendampingan perizinan PIRT",
    "additionalNotes": "Terima kasih atas bimbingannya.",
    "businessProgressNote": "Penjualan meningkat 35%",
    "satisfactionScore": 5
  }
  ```
- **Riwayat Seluruh Survei Saya:** `GET /api/participant/surveys/history`

### D. Sertifikat Digital

- **Sertifikat Pelatihan Spesifik:** `GET /api/participant/trainings/{id}/learning/certificate`
- **Daftar Semua Sertifikat Peserta:** `GET /api/participant/certificates`

---

## 9. Kuis Interaktif & Arena Sketsa Real-Time (LiveKit DataChannel)

Modul Kuis mendukung **5 tipe soal** (`MULTIPLE_CHOICE`, `ESSAY`, `WORD_BLANK`, `CARD_FLIP`, `GARTIC_CONCEPT`) dengan kebijakan kuis konsisten (`CONSISTENT`) maupun campuran (`MIXED`), urutan berurutan/acak (`SEQUENTIAL`/`RANDOM`), bonus streak, XP, dan Papan Peringkat Live.

### A. Daftar Kuis & Arena dalam Pelatihan

- **Endpoint:** `GET /api/participant/trainings/{id}/learning/quizzes`
- **Output (`200`):** Array `ParticipantQuizArenaSummaryDTO[]`:

```json
{
  "success": true,
  "data": [
    {
      "id": "cm...",
      "trainingId": "cm...",
      "trainingCode": "TRN-2026-01",
      "trainingTitle": "Pengembangan Aplikasi Web REST API",
      "title": "Kuis Cepat Konsep Backend",
      "description": "...",
      "category": "EVALUATION",
      "status": "OPEN",
      "language": "ID",
      "questionModePolicy": "CONSISTENT",
      "consistentType": "MULTIPLE_CHOICE",
      "questionOrder": "SEQUENTIAL",
      "streakBonusEnabled": true,
      "allowRetry": true,
      "passingScore": 70,
      "maxAttempts": null,
      "itemsCount": 10,
      "questionTypes": ["MULTIPLE_CHOICE"],
      "myAttemptsCount": 1,
      "myBestPercentage": 90,
      "myTotalXp": 1150,
      "myLatestStatus": "AUTO_GRADED",
      "hasGartic": false
    }
  ]
}
```

> **Catatan UI Mobile:**
>
> - Jika `category === "EVALUATION"`, nilai kuis memengaruhi rekap nilai pelatihan. Jika `"FUN_ARENA"`, fokus pada gamifikasi poin & XP.
> - Jika `hasGartic === true`, arahkan ke mode **Lobby & Room Mabar Sketsa Real-Time** (Bagian 9D di bawah).

### B. Detail Soal Kuis, Riwayat Attempt & Leaderboard Arena

- **Endpoint:** `GET /api/participant/trainings/{id}/learning/quizzes/{arenaId}`
- **Output (`200`):**
  - `data.arena`: Info lengkap arena.
  - `data.items`: Array soal (`ParticipantQuizItemDTO[]`). Kunci jawaban **tidak dikirim sebelum submit**! Bentuk item sesuai `type`:
    - `MULTIPLE_CHOICE`: `choices: [{ id, text, color }]`
    - `WORD_BLANK`: `wordBlank: { pattern: "co_n___", lengthHint: 7 }` (+ `clue`)
    - `CARD_FLIP`: `cardFlip: { frontText, backText, flipHint }`
    - `ESSAY`: `prompt`, `clue`
    - `GARTIC_CONCEPT`: `gartic: { categoryHint, drawDurationSec, letterHint }`
  - `data.myAttempts`: Riwayat jawaban & nilai peserta sebelumnya (`ParticipantQuizAttemptResultDTO[]`).
  - `data.leaderboard`: Top ranking peserta di arena ini (`QuizLeaderboardEntryDTO[]`).

### C. Submit Jawaban Kuis & Hitung Auto-Score + Streak XP

- **Endpoint:** `POST /api/participant/trainings/{id}/learning/quizzes/{arenaId}`
- **Body Request (`application/json`):**

```json
{
  "durationSeconds": 94,
  "answers": [
    {
      "quizItemId": "item_mc_1",
      "selectedOptionId": "opt_b",
      "elapsedSeconds": 8
    },
    {
      "quizItemId": "item_essay_2",
      "essayText": "REST API memakai metode HTTP GET, POST, PUT, dan DELETE secara stateless."
    },
    {
      "quizItemId": "item_word_3",
      "wordGuess": "connect"
    },
    {
      "quizItemId": "item_card_4",
      "cardMastered": true,
      "cardsFlippedCount": 1
    },
    {
      "quizItemId": "item_gartic_5",
      "garticGuess": "basis data"
    }
  ]
}
```

- **Output (`200`):** Mengembalikan `ParticipantQuizAttemptResultDTO` lengkap berisi `autoScore`, `finalScore`, `maxPossibleScore`, `percentageScore`, `xpEarned`, `maxStreak`, `needsReview` (jika ada soal Essay), serta `answers[]` lengkap dengan `correctInfo` dan `matchedKeywords`.

### D. Papan Peringkat Global & Per Pelatihan (Gamification Leaderboard)

- **Endpoint:** `GET /api/quizzes/leaderboard?scope=GLOBAL` atau `?scope=TRAINING&trainingId={id}`
- **Output (`200`):** Array `QuizLeaderboardEntryDTO[]` (`rank`, `userId`, `fullName`, `avatarUrl`, `bestPercentage`, `bestScore`, `totalXp`, `maxStreak`, `fastestDurationSec`).

### E. Arena Sketsa Konsep Real-Time (Multiplayer Room via LiveKit DataChannel)

Gunakan **LiveKit DataChannel (`livekit-client`)** agar tarikan kuas kanvas & pembaruan room/chat berlangsung `< 50ms` tanpa polling berulang ke database!

1. **List Room Terbuka:** `GET .../quizzes/{arenaId}/rooms`
2. **Buat Room Baru (Mabar atau Mode Demo Sendiri):**
   - `POST .../quizzes/{arenaId}/rooms`
   - **Body Request:**
   ```json
   {
     "name": "Room Kelas A Malam",
     "isSoloDemo": false,
     "maxPlayers": 12,
     "totalRounds": 4,
     "drawDurationSec": 60
   }
   ```
3. **Gabung ke Room:**
   - `POST .../quizzes/{arenaId}/rooms/join`
   - **Body Request:** `{ "roomIdOrCode": "SKT-4821" }`
4. **Ambil State Room:** `GET .../quizzes/{arenaId}/rooms/{roomId}`
5. **Mulai Permainan (Khusus Host/Pembuat Room):**
   - `POST .../quizzes/{arenaId}/rooms/{roomId}/start`
   - **Body Request:** `{ "allowSoloOverride": false }` _(set `true` jika host ingin langsung mulai sendiri untuk simulasi/demo)._
6. **Simpan Snapshot Kanvas PNG ke Database (Dipanggil saat jari diangkat / selesai goresan / clear kanvas):**
   - `POST .../quizzes/{arenaId}/rooms/{roomId}/draw`
   - **Body Request:** `{ "dataUrl": "data:image/png;base64,..." }` _(atau `null` saat dihapus bersih)_.
7. **Kirim Chat / Tebakan Konsep:**
   - `POST .../quizzes/{arenaId}/rooms/{roomId}/chat`
   - **Body Request:** `{ "content": "rantai pasok" }` _(otomatis huruf kecil di server; jika benar memberi poin + XP + streak, jika hampir benar menampilkan petunjuk, jika chat biasa masuk ke obrolan room)_.
8. **Token LiveKit DataChannel (Data-Only, Tanpa Kamera/Mikrofon):**
   - **Lobby Room:** `GET .../quizzes/{arenaId}/rooms/token`
   - **Dalam Room Mabar:** `GET .../quizzes/{arenaId}/rooms/{roomId}/token`
   - **Mode Campuran Gartic:** `GET .../quizzes/{arenaId}/gartic/token` (+ simpan snapshot: `POST .../quizzes/{arenaId}/gartic` dengan `{ "promptId": "...", "dataUrl": "..." }`)
   - **Output Token (`200`):** `{ "success": true, "data": { "token": "...", "serverUrl": "wss://...", "roomName": "...", "identity": "userId" } }`
   - **Format Paket JSON DataChannel yang Dikirim/Diterima Klien:**
     - Lobi: `{ "type": "lobby_refresh" }`
     - Room Sketsa:
       - `{ "type": "stroke_segment", "x0": 120, "y0": 80, "x1": 126, "y1": 85, "color": "#1E293B", "size": 5, "round": 1 }` _(validasi di UI penerima bahwa `participant.identity === room.currentDrawerUserId`)_
       - `{ "type": "canvas_clear", "round": 1 }`
       - `{ "type": "room_sync" }` _(memicu satu kali `GET .../rooms/{roomId}` saat ada player masuk, ronde mulai/berganti, atau chat dikirim)_

---

## 10. Profil Peserta, Dokumen, Keamanan & Pengumuman/Notifikasi/Chat

### A. Profil & Dokumen Peserta

- **Biodata & Dokumen Peserta:**
  - `GET /api/participant/profile`
  - `PATCH /api/participant/profile`
    - Mendukung `application/json` (field `UpdateParticipantProfileInput`: `fullName` wajib, ditambah field opsional `nik`, `phone`, `birthPlace`, `birthDate`, `gender`, `provinceCode`, `regencyCode`, `districtCode`, `villageCode`, `address`, `postalCode`, `education`, `institution`, `major`, `graduationYear`, `occupation`, `companyName`, `position`, `businessName`, `businessField`, `interest`, `purpose`, `motivation`, `avatarDataUrl`, `removedDocIds`, `removedSlotKeys`).
    - Mendukung `multipart/form-data` untuk upload dokumen sekaligus: field `payload` (JSON string dari input di atas) + file optional `doc_ktp`, `doc_ijazah`, `doc_sertifikat`, `doc_additional`.
- **Overview & Profil Akun Umum:**
  - `GET /api/account/profile/overview`
  - `GET /api/account/profile` & `PATCH /api/account/profile`
  - `GET /api/account/media` & `POST /api/account/media` / `DELETE /api/account/media/{id}`
  - `GET /api/account/sessions` & `POST /api/account/sessions/heartbeat`
  - `GET /api/account/activity-logs`

### B. Ganti Kata Sandi

- **Endpoint:** `PATCH /api/account/password` _(atau `POST /api/account/password`)_
- **Body Request:**

```json
{
  "currentPassword": "PasswordLama123!",
  "newPassword": "PasswordBaru456!",
  "confirmPassword": "PasswordBaru456!"
}
```

_(Aturan: minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka atau simbol khusus)._

### C. Pengumuman Kelas & Global

- **Daftar Pengumuman:** `GET /api/announcements` _(Query opsional: `scope=GLOBAL|CLASS`, `category`, `trainingId`, `search`, `unreadOnly=true`)_
- **Tandai Sudah Dibaca:** `POST /api/announcements/read` → Body `{ "announcementId": "cm..." }` atau `{ "all": true }`

### D. Notifikasi Sistem

- **Ambil Notifikasi:** `GET /api/notifications?limit=20`
- **Tandai Dibaca:** `PATCH /api/notifications` → Body `{ "id": "notifId", "read": true }` atau `{ "markAll": true, "read": true }`

### E. Ruang Chat, Voice Note, Kirim Berkas & Panggilan LiveKit

- **Daftar Ruang Chat & Kontak:** `GET /api/chat/rooms` (dan `GET /api/chat/contacts`, `GET /api/chat/unread`)
- **Buka/Buat Ruang Chat Direct atau Grup Pelatihan:**
  - `POST /api/chat/rooms` → Body `{ "targetUserId": "cm..." }` _(chat pribadi)_ atau `{ "type": "TRAINING_GROUP", "trainingId": "cm..." }` _(grup kelas)_
- **Ambil & Kirim Pesan:**
  - `GET /api/chat/rooms/{roomId}/messages?limit=60&beforeId=...`
  - `POST /api/chat/rooms/{roomId}/messages` → Body `{ "body": "Halo!", "type": "TEXT" }` _(atau `"IMAGE"` / `"FILE"` bersama `attachmentUrl`, `attachmentName`, `attachmentMime`, `attachmentSize`, `replyToId`)_
  - `POST /api/chat/rooms/{roomId}/read` _(tandai chat terbaca)_
- **Upload Lampiran Chat / Voice Note (Max 20 MB):**
  - `POST /api/chat/upload` (`multipart/form-data` dengan field `file`)
- **Panggilan Suara / Video Call (LiveKit):**
  - **Mulai / Gabung Panggilan:** `POST /api/chat/rooms/{roomId}/call` → Body `{ "mode": "VIDEO" }` _(atau `"AUDIO"`)_. Mengembalikan `token`, `serverUrl`, dan `roomName` LiveKit!
  - **Cek Panggilan Aktif:** `GET /api/chat/rooms/{roomId}/call` atau `GET /api/chat/calls/active`
  - **Keluar / Akhiri Panggilan:** `DELETE /api/chat/rooms/{roomId}/call`

---

## 11. Contoh Helper Client untuk Mobile (TypeScript / React Native)

```ts
// src/services/apiClient.ts (NataTa Mobile - Expo / React Native)
const BASE_URL = 'http://192.168.1.10:3000' // Ganti dengan IP LAN atau domain production Anda

let authToken: string | null = null

export function setAuthToken(token: string | null) {
  authToken = token
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers as Record<string, string> | undefined)
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  })

  const json = await res.json().catch(() => null)

  if (!res.ok || json?.success === false) {
    const err = new Error(json?.message || `HTTP Error ${res.status}`) as Error & {
      status?: number
      fieldErrors?: Record<string, string>
    }
    err.status = res.status
    err.fieldErrors = json?.fieldErrors
    throw err
  }

  return json as T
}
```

### Contoh Login & Mengambil Daftar Kuis Pelatihan:

```ts
// 1. Login Peserta
const loginRes = await apiRequest<{
  success: boolean
  data: { token: string; roles: string[]; redirectTo: string }
}>('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ identifier: 'budi.santoso', password: 'PasswordKuat123!' })
})

setAuthToken(loginRes.data.token)

// 2. Ambil Daftar Pelatihan Saya
const myTrainings = await apiRequest<{ success: boolean; data: unknown[] }>('/api/participant/trainings')

// 3. Ambil Kuis di Pelatihan Tertentu
const quizzes = await apiRequest<{ success: boolean; data: unknown[] }>(
  `/api/participant/trainings/${trainingId}/learning/quizzes`
)
```
