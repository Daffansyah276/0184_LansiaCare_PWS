-- Schema Basis Data LansiaCare (PostgreSQL)
CREATE TABLE IF NOT EXISTS akun (
    id_akun SERIAL PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('Petugas', 'Keluarga')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lansia (
    id_lansia SERIAL PRIMARY KEY,
    nik VARCHAR(16) UNIQUE NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    tanggal_lahir DATE NOT NULL,
    jenis_kelamin VARCHAR(15) NOT NULL CHECK (jenis_kelamin IN ('Laki-laki', 'Perempuan')),
    alamat TEXT NOT NULL,
    tensi_sistolik INTEGER NULL,
    tensi_diastolik INTEGER NULL,
    gula_darah INTEGER NULL,
    tanggal_periksa DATE NULL,
    id_akun INTEGER NULL REFERENCES akun(id_akun) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jadwal (
    id_jadwal SERIAL PRIMARY KEY,
    nama_kegiatan VARCHAR(100) NOT NULL,
    tanggal DATE NOT NULL,
    waktu VARCHAR(30) NOT NULL,
    lokasi VARCHAR(150) NOT NULL,
    keterangan TEXT NULL,
    id_akun INTEGER NULL REFERENCES akun(id_akun) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indeks untuk optimasi pencarian (Search) berdasarkan nama, NIK, tanggal, dan lokasi
CREATE INDEX IF NOT EXISTS idx_lansia_nama ON lansia (nama_lengkap);
CREATE INDEX IF NOT EXISTS idx_lansia_nik ON lansia (nik);
CREATE INDEX IF NOT EXISTS idx_jadwal_tanggal ON jadwal (tanggal);
CREATE INDEX IF NOT EXISTS idx_jadwal_nama ON jadwal (nama_kegiatan);
