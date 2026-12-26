# LansiaCare REST API

Backend REST API untuk sistem layanan **Posyandu Lansia (LansiaCare)** yang dibangun menggunakan **Node.js**, **Express.js**, **Sequelize ORM**, dan **PostgreSQL (Supabase)**, dilengkapi autentikasi **JWT (Access Token & Refresh Token)**, otorisasi berbasis peran (**RBAC**), dokumentasi interaktif **Swagger / OpenAPI**, serta siap di-deploy ke **Vercel**.

---

## Teknologi yang Digunakan

- **Runtime & Framework**: Node.js, Express.js 5
- **Database & ORM**: PostgreSQL (lokal / Supabase), Sequelize 6, `pg`
- **Keamanan**: `jsonwebtoken` (JWT Access & Refresh Token), `bcrypt`, CORS
- **Dokumentasi API**: Swagger / OpenAPI 3.0 (`swagger-ui-express`)
- **Deployment**: Vercel Serverless Functions

---

## Arsitektur & Struktur Folder

```text
0184_LansiaCare_PWS/
├── api/
│   └── index.js                 # Entry point Vercel Serverless
├── database/
│   └── schema.sql               # Skema SQL PostgreSQL / Supabase (6 tabel + indeks)
├── src/
│   ├── config/
│   │   ├── db.js                # Koneksi Sequelize (lokal / DATABASE_URL SSL)
│   │   ├── initDb.js            # Helper inisialisasi database & skema
│   │   └── swagger.js           # Spesifikasi OpenAPI 3.0
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dokterController.js
│   │   ├── jadwalController.js
│   │   ├── kehadiranController.js
│   │   ├── lansiaController.js
│   │   ├── perawatController.js
│   │   └── searchController.js
│   ├── middleware/
│   │   └── authMiddleware.js    # Verifikasi JWT & RBAC (authorizeRoles)
│   ├── models/
│   │   ├── Akun.js
│   │   ├── Dokter.js
│   │   ├── Jadwal.js
│   │   ├── Kehadiran.js
│   │   ├── Lansia.js
│   │   ├── Perawat.js
│   │   └── index.js             # Registrasi model & relasi (1:N dan M:N)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dokterRoutes.js
│   │   ├── jadwalRoutes.js
│   │   ├── kehadiranRoutes.js
│   │   ├── lansiaRoutes.js
│   │   ├── perawatRoutes.js
│   │   └── searchRoutes.js
│   └── app.js                   # Konfigurasi Express, Swagger UI, routing, error handler
├── .env.example
├── index.js                     # Entry point development lokal
├── package.json
└── vercel.json                  # Konfigurasi routing Vercel
```
---

## Cara Menjalankan Secara Lokal

1. **Install dependensi**
   ```bash
   npm install
   ```

2. **Salin dan isi environment variable**
   Salin `.env.example` menjadi `.env`, lalu sesuaikan nilai `DB_*` (atau `DATABASE_URL` untuk Supabase) serta `JWT_SECRET` dan `JWT_REFRESH_SECRET`:
   ```env
   NODE_ENV=development
   PORT=3000
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=lansiacare_db
   DB_PASSWORD=password_anda
   DB_PORT=5432
   JWT_SECRET=rahasia_access_token
   JWT_REFRESH_SECRET=rahasia_refresh_token
   JWT_EXPIRES_IN=15m
   JWT_REFRESH_EXPIRES_IN=7d
   ```

3. **Inisialisasi database & tabel**
   Jalankan file `database/schema.sql` di PostgreSQL / SQL Editor Supabase, atau jalankan:
   ```bash
   node src/config/initDb.js
   ```

4. **Jalankan server**
   ```bash
   npm run dev
   ```

5. **Akses API & Dokumentasi Swagger**
   - Base URL: `http://localhost:3000`
   - Swagger UI: `http://localhost:3000/api-docs`
   - OpenAPI JSON: `http://localhost:3000/api-docs.json`

---

## Daftar Endpoint Utama

| Modul | Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- | --- |
| Auth | `POST` | `/api/auth/register` | Publik | Registrasi akun (`Petugas` / `Keluarga`) |
| Auth | `POST` | `/api/auth/login` | Publik | Login & mendapatkan access + refresh token |
| Auth | `POST` | `/api/auth/refresh` | Publik | Memperbarui access token dengan refresh token |
| Auth | `GET` / `PUT` | `/api/auth/profile` | Login | Lihat & perbarui profil akun |
| Lansia | `GET` | `/api/lansia?search=` | Login | Daftar & cari peserta lansia |
| Lansia | `GET` | `/api/lansia/:id` | Login | Detail peserta lansia |
| Lansia | `POST` | `/api/lansia` | `Petugas` | Tambah peserta lansia |
| Lansia | `PUT` | `/api/lansia/:id` | `Petugas` | Perbarui data lansia |
| Lansia | `PUT` | `/api/lansia/:id/pemeriksaan` | `Petugas` | Perbarui hasil pemeriksaan vital |
| Lansia | `DELETE` | `/api/lansia/:id` | `Petugas` | Hapus peserta lansia |
| Jadwal | `GET` | `/api/jadwal?search=` | Login | Daftar & cari jadwal kegiatan |
| Jadwal | `GET` | `/api/jadwal/:id` | Login | Detail jadwal kegiatan |
| Jadwal | `POST` / `PUT` / `DELETE` | `/api/jadwal` (`/:id`) | `Petugas` | Kelola jadwal kegiatan |
| Perawat | `GET` | `/api/perawat?search=&status_aktif=` | Login | Daftar & cari data perawat |
| Perawat | `GET` | `/api/perawat/:id` | Login | Detail data perawat |
| Perawat | `POST` / `PUT` / `DELETE` | `/api/perawat` (`/:id`) | `Petugas` | Kelola data perawat |
| Dokter | `GET` | `/api/dokter?search=&status_aktif=` | Login | Daftar & cari data dokter |
| Dokter | `GET` | `/api/dokter/:id` | Login | Detail data dokter |
| Dokter | `POST` / `PUT` / `DELETE` | `/api/dokter` (`/:id`) | `Petugas` | Kelola data dokter |
| Kehadiran | `GET` | `/api/kehadiran?search=&status_hadir=&id_jadwal=&id_lansia=` | Login | Daftar & cari presensi (M:N) |
| Kehadiran | `GET` | `/api/kehadiran/:id` | Login | Detail presensi |
| Kehadiran | `POST` / `PUT` / `DELETE` | `/api/kehadiran` (`/:id`) | `Petugas` | Kelola presensi lansia |
| Search | `GET` | `/api/search?q=` | Login | Pencarian global lintas 5 entitas |

---

## Cara Menggunakan Swagger UI (`/api-docs`)

1. Buka `/api-docs` (lokal atau URL Vercel).
2. Jalankan **`POST /api/auth/login`** (atau register terlebih dahulu via `POST /api/auth/register`).
3. Salin nilai `access_token` dari response JSON.
4. Klik tombol **Authorize** di kanan atas halaman Swagger UI.
5. Tempel `access_token` (tanpa kata `Bearer`), lalu klik **Authorize**.
6. Sekarang seluruh endpoint yang terproteksi bisa langsung diuji melalui **Try it out**.

---

## Deployment ke Vercel

1. Pastikan proyek sudah di-push ke GitHub dengan nama repositori sesuai format: `4NIMBelakang_NamaProject_PWS`.
2. Import repositori ke **Vercel**.
3. Tambahkan Environment Variables di Vercel:
   - `NODE_ENV=production`
   - `DATABASE_URL=<connection_string_supabase>`
   - `JWT_SECRET=<secret_anda>`
   - `JWT_REFRESH_SECRET=<refresh_secret_anda>`
   - `JWT_EXPIRES_IN=15m`
   - `JWT_REFRESH_EXPIRES_IN=7d`
4. Deploy dan pastikan endpoint `/` serta `/api-docs` dapat diakses secara online.
