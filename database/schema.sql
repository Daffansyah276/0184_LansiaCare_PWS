-- Schema Basis Data LansiaCare (PostgreSQL / Supabase)
-- 6 Entitas Utama: akun, perawat, dokter, lansia, jadwal, kehadiran

CREATE TABLE IF NOT EXISTS akun (
    id_akun SERIAL PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('Petugas', 'Keluarga')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS perawat (
    id_perawat SERIAL PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    no_str VARCHAR(50) UNIQUE NULL,
    spesialisasi VARCHAR(100) NOT NULL DEFAULT 'Keperawatan Geriatri',
    no_telepon VARCHAR(20) NOT NULL,
    status_aktif VARCHAR(15) NOT NULL DEFAULT 'Aktif' CHECK (status_aktif IN ('Aktif', 'Nonaktif')),
    id_akun INTEGER NULL REFERENCES akun(id_akun) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dokter (
    id_dokter SERIAL PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    no_str VARCHAR(50) UNIQUE NULL,
    spesialisasi VARCHAR(100) NOT NULL DEFAULT 'Dokter Umum',
    no_telepon VARCHAR(20) NOT NULL,
    jadwal_praktik VARCHAR(150) NULL,
    status_aktif VARCHAR(15) NOT NULL DEFAULT 'Aktif' CHECK (status_aktif IN ('Aktif', 'Nonaktif')),
    id_akun INTEGER NULL REFERENCES akun(id_akun) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
    id_perawat INTEGER NULL REFERENCES perawat(id_perawat) ON DELETE SET NULL,
    id_dokter INTEGER NULL REFERENCES dokter(id_dokter) ON DELETE SET NULL,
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
    id_perawat INTEGER NULL REFERENCES perawat(id_perawat) ON DELETE SET NULL,
    id_dokter INTEGER NULL REFERENCES dokter(id_dokter) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kehadiran (
    id_kehadiran SERIAL PRIMARY KEY,
    id_lansia INTEGER NOT NULL REFERENCES lansia(id_lansia) ON DELETE CASCADE,
    id_jadwal INTEGER NOT NULL REFERENCES jadwal(id_jadwal) ON DELETE CASCADE,
    status_hadir VARCHAR(20) NOT NULL DEFAULT 'Hadir' CHECK (status_hadir IN ('Hadir', 'Izin', 'Tidak Hadir')),
    catatan TEXT NULL,
    id_akun INTEGER NULL REFERENCES akun(id_akun) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_kehadiran_lansia_jadwal UNIQUE (id_lansia, id_jadwal)
);

-- Indeks untuk optimasi pencarian (Search) dan relasi
CREATE INDEX IF NOT EXISTS idx_perawat_nama ON perawat (nama_lengkap);
CREATE INDEX IF NOT EXISTS idx_dokter_nama ON dokter (nama_lengkap);
CREATE INDEX IF NOT EXISTS idx_lansia_nama ON lansia (nama_lengkap);
CREATE INDEX IF NOT EXISTS idx_lansia_nik ON lansia (nik);
CREATE INDEX IF NOT EXISTS idx_jadwal_tanggal ON jadwal (tanggal);
CREATE INDEX IF NOT EXISTS idx_jadwal_nama ON jadwal (nama_kegiatan);
CREATE INDEX IF NOT EXISTS idx_kehadiran_lansia ON kehadiran (id_lansia);
CREATE INDEX IF NOT EXISTS idx_kehadiran_jadwal ON kehadiran (id_jadwal);
