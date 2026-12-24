const pool = require('../config/db');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

async function getAllJadwal(req, res, next) {
    try {
        const search = (req.query.search || req.query.q || '').trim();
        let result;

        if (search) {
            const pattern = `%${search}%`;
            result = await pool.query(
                `SELECT id_jadwal, nama_kegiatan, TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                        waktu, lokasi, keterangan, id_akun
                 FROM jadwal
                 WHERE nama_kegiatan ILIKE $1
                    OR lokasi ILIKE $1
                    OR TO_CHAR(tanggal, 'YYYY-MM-DD') ILIKE $1
                 ORDER BY tanggal ASC, waktu ASC`,
                [pattern]
            );
        } else {
            result = await pool.query(
                `SELECT id_jadwal, nama_kegiatan, TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                        waktu, lokasi, keterangan, id_akun
                 FROM jadwal
                 ORDER BY tanggal ASC, waktu ASC`
            );
        }

        return res.status(200).json({
            status: 'success',
            data: result.rows
        });
    } catch (err) {
        next(err);
    }
}

async function getJadwalById(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID jadwal kegiatan tidak valid.'
            });
        }

        const result = await pool.query(
            `SELECT id_jadwal, nama_kegiatan, TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                    waktu, lokasi, keterangan, id_akun
             FROM jadwal
             WHERE id_jadwal = $1`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data jadwal kegiatan tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function createJadwal(req, res, next) {
    try {
        const { nama_kegiatan, tanggal, waktu, lokasi, keterangan } = req.body || {};

        if (!nama_kegiatan || !tanggal || !waktu || !lokasi) {
            return res.status(400).json({
                status: 'error',
                message: 'Kolom wajib (nama_kegiatan, tanggal, waktu, lokasi) harus diisi.'
            });
        }

        const cleanNama = String(nama_kegiatan).trim();
        const cleanTanggal = String(tanggal).trim();
        const cleanWaktu = String(waktu).trim();
        const cleanLokasi = String(lokasi).trim();
        const cleanKeterangan = keterangan !== undefined && keterangan !== null
            ? String(keterangan).trim()
            : null;

        if (!cleanNama || !cleanWaktu || !cleanLokasi) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama kegiatan, waktu, dan lokasi tidak boleh kosong.'
            });
        }

        if (!DATE_REGEX.test(cleanTanggal)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal harus YYYY-MM-DD.'
            });
        }

        const result = await pool.query(
            `INSERT INTO jadwal (nama_kegiatan, tanggal, waktu, lokasi, keterangan, id_akun)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id_jadwal, nama_kegiatan, TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                       waktu, lokasi, keterangan, id_akun`,
            [cleanNama, cleanTanggal, cleanWaktu, cleanLokasi, cleanKeterangan || null, req.user.user_id]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Jadwal kegiatan Posyandu berhasil ditambahkan.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function updateJadwal(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID jadwal kegiatan tidak valid.'
            });
        }

        const existing = await pool.query('SELECT * FROM jadwal WHERE id_jadwal = $1', [id]);
        if (existing.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data jadwal kegiatan tidak ditemukan.'
            });
        }

        const current = existing.rows[0];
        const {
            nama_kegiatan = current.nama_kegiatan,
            tanggal,
            waktu = current.waktu,
            lokasi = current.lokasi,
            keterangan
        } = req.body || {};

        const cleanNama = String(nama_kegiatan).trim();
        const cleanTanggal = tanggal
            ? String(tanggal).trim()
            : current.tanggal.toISOString().slice(0, 10);
        const cleanWaktu = String(waktu).trim();
        const cleanLokasi = String(lokasi).trim();
        const cleanKeterangan = keterangan !== undefined
            ? (keterangan === null ? null : String(keterangan).trim())
            : current.keterangan;

        if (!cleanNama || !cleanWaktu || !cleanLokasi) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama kegiatan, waktu, dan lokasi tidak boleh kosong.'
            });
        }

        if (!DATE_REGEX.test(cleanTanggal)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal harus YYYY-MM-DD.'
            });
        }

        const result = await pool.query(
            `UPDATE jadwal
             SET nama_kegiatan = $1,
                 tanggal = $2,
                 waktu = $3,
                 lokasi = $4,
                 keterangan = $5,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id_jadwal = $6
             RETURNING id_jadwal, nama_kegiatan, TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                       waktu, lokasi, keterangan, id_akun`,
            [cleanNama, cleanTanggal, cleanWaktu, cleanLokasi, cleanKeterangan || null, id]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Jadwal kegiatan Posyandu berhasil diperbarui.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function deleteJadwal(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID jadwal kegiatan tidak valid.'
            });
        }

        const result = await pool.query(
            'DELETE FROM jadwal WHERE id_jadwal = $1 RETURNING id_jadwal, nama_kegiatan',
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data jadwal kegiatan tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Jadwal kegiatan Posyandu berhasil dihapus.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllJadwal,
    getJadwalById,
    createJadwal,
    updateJadwal,
    deleteJadwal
};
