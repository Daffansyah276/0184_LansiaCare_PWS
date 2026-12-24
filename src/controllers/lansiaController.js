const pool = require('../config/db');

const NIK_REGEX = /^\d{16}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_GENDER = ['Laki-laki', 'Perempuan'];

function validatePositiveInt(value, fieldName, min, max) {
    if (value === undefined || value === null || value === '') {
        return { valid: true, value: null };
    }
    const num = Number(value);
    if (!Number.isInteger(num) || num <= 0) {
        return {
            valid: false,
            message: `${fieldName} harus berupa bilangan bulat positif yang valid.`
        };
    }
    if (num < min || num > max) {
        return {
            valid: false,
            message: `${fieldName} harus berada dalam rentang fisiologis yang wajar (${min}–${max}).`
        };
    }
    return { valid: true, value: num };
}

async function getAllLansia(req, res, next) {
    try {
        const search = (req.query.search || req.query.q || '').trim();
        let result;

        if (search) {
            const pattern = `%${search}%`;
            result = await pool.query(
                `SELECT id_lansia, nik, nama_lengkap, TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                        jenis_kelamin, alamat, tensi_sistolik, tensi_diastolik, gula_darah,
                        TO_CHAR(tanggal_periksa, 'YYYY-MM-DD') AS tanggal_periksa, id_akun
                 FROM lansia
                 WHERE nama_lengkap ILIKE $1 OR nik ILIKE $1
                 ORDER BY id_lansia DESC`,
                [pattern]
            );
        } else {
            result = await pool.query(
                `SELECT id_lansia, nik, nama_lengkap, TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                        jenis_kelamin, alamat, tensi_sistolik, tensi_diastolik, gula_darah,
                        TO_CHAR(tanggal_periksa, 'YYYY-MM-DD') AS tanggal_periksa, id_akun
                 FROM lansia
                 ORDER BY id_lansia DESC`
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

async function getLansiaById(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID peserta lansia tidak valid.'
            });
        }

        const result = await pool.query(
            `SELECT id_lansia, nik, nama_lengkap, TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                    jenis_kelamin, alamat, tensi_sistolik, tensi_diastolik, gula_darah,
                    TO_CHAR(tanggal_periksa, 'YYYY-MM-DD') AS tanggal_periksa, id_akun
             FROM lansia
             WHERE id_lansia = $1`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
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

async function createLansia(req, res, next) {
    try {
        const {
            nik,
            nama_lengkap,
            tanggal_lahir,
            jenis_kelamin,
            alamat,
            tensi_sistolik,
            tensi_diastolik,
            gula_darah,
            tanggal_periksa
        } = req.body || {};

        if (!nik || !nama_lengkap || !tanggal_lahir || !jenis_kelamin || !alamat) {
            return res.status(400).json({
                status: 'error',
                message: 'Kolom wajib (nik, nama_lengkap, tanggal_lahir, jenis_kelamin, alamat) harus diisi.'
            });
        }

        const cleanNik = String(nik).trim();
        if (!NIK_REGEX.test(cleanNik)) {
            return res.status(400).json({
                status: 'error',
                message: 'NIK harus terdiri dari tepat 16 digit angka.'
            });
        }

        if (!DATE_REGEX.test(String(tanggal_lahir).trim())) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_lahir harus YYYY-MM-DD.'
            });
        }

        if (!VALID_GENDER.includes(String(jenis_kelamin).trim())) {
            return res.status(400).json({
                status: 'error',
                message: "Jenis kelamin harus bernilai 'Laki-laki' atau 'Perempuan'."
            });
        }

        const existingNik = await pool.query(
            'SELECT id_lansia FROM lansia WHERE nik = $1',
            [cleanNik]
        );
        if (existingNik.rowCount > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'NIK sudah terdaftar pada sistem.'
            });
        }

        const sistolikCheck = validatePositiveInt(tensi_sistolik, 'Tekanan darah sistolik', 40, 300);
        if (!sistolikCheck.valid) {
            return res.status(400).json({ status: 'error', message: sistolikCheck.message });
        }

        const diastolikCheck = validatePositiveInt(tensi_diastolik, 'Tekanan darah diastolik', 20, 200);
        if (!diastolikCheck.valid) {
            return res.status(400).json({ status: 'error', message: diastolikCheck.message });
        }

        const gulaCheck = validatePositiveInt(gula_darah, 'Kadar gula darah', 20, 1000);
        if (!gulaCheck.valid) {
            return res.status(400).json({ status: 'error', message: gulaCheck.message });
        }

        const hasVital = sistolikCheck.value !== null || diastolikCheck.value !== null || gulaCheck.value !== null;
        const cleanTanggalPeriksa = tanggal_periksa
            ? String(tanggal_periksa).trim()
            : (hasVital ? new Date().toISOString().slice(0, 10) : null);

        if (cleanTanggalPeriksa && !DATE_REGEX.test(cleanTanggalPeriksa)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_periksa harus YYYY-MM-DD.'
            });
        }

        const result = await pool.query(
            `INSERT INTO lansia (
                nik, nama_lengkap, tanggal_lahir, jenis_kelamin, alamat,
                tensi_sistolik, tensi_diastolik, gula_darah, tanggal_periksa, id_akun
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id_lansia, nik, nama_lengkap, TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                       jenis_kelamin, alamat, tensi_sistolik, tensi_diastolik, gula_darah,
                       TO_CHAR(tanggal_periksa, 'YYYY-MM-DD') AS tanggal_periksa, id_akun`,
            [
                cleanNik,
                String(nama_lengkap).trim(),
                String(tanggal_lahir).trim(),
                String(jenis_kelamin).trim(),
                String(alamat).trim(),
                sistolikCheck.value,
                diastolikCheck.value,
                gulaCheck.value,
                cleanTanggalPeriksa,
                req.user.user_id
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Data peserta lansia berhasil ditambahkan.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function updateLansia(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID peserta lansia tidak valid.'
            });
        }

        const existing = await pool.query('SELECT * FROM lansia WHERE id_lansia = $1', [id]);
        if (existing.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        const current = existing.rows[0];
        const {
            nik = current.nik,
            nama_lengkap = current.nama_lengkap,
            tanggal_lahir,
            jenis_kelamin = current.jenis_kelamin,
            alamat = current.alamat,
            tensi_sistolik,
            tensi_diastolik,
            gula_darah,
            tanggal_periksa
        } = req.body || {};

        const cleanNik = String(nik).trim();
        if (!NIK_REGEX.test(cleanNik)) {
            return res.status(400).json({
                status: 'error',
                message: 'NIK harus terdiri dari tepat 16 digit angka.'
            });
        }

        const dupNik = await pool.query(
            'SELECT id_lansia FROM lansia WHERE nik = $1 AND id_lansia <> $2',
            [cleanNik, id]
        );
        if (dupNik.rowCount > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'NIK sudah digunakan oleh peserta lansia lain.'
            });
        }

        const finalTanggalLahir = tanggal_lahir
            ? String(tanggal_lahir).trim()
            : current.tanggal_lahir.toISOString().slice(0, 10);

        if (!DATE_REGEX.test(finalTanggalLahir)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_lahir harus YYYY-MM-DD.'
            });
        }

        const cleanGender = String(jenis_kelamin).trim();
        if (!VALID_GENDER.includes(cleanGender)) {
            return res.status(400).json({
                status: 'error',
                message: "Jenis kelamin harus bernilai 'Laki-laki' atau 'Perempuan'."
            });
        }

        if (!String(nama_lengkap).trim() || !String(alamat).trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap dan alamat tidak boleh kosong.'
            });
        }

        const sistolikVal = tensi_sistolik !== undefined ? tensi_sistolik : current.tensi_sistolik;
        const diastolikVal = tensi_diastolik !== undefined ? tensi_diastolik : current.tensi_diastolik;
        const gulaVal = gula_darah !== undefined ? gula_darah : current.gula_darah;

        const sistolikCheck = validatePositiveInt(sistolikVal, 'Tekanan darah sistolik', 40, 300);
        if (!sistolikCheck.valid) {
            return res.status(400).json({ status: 'error', message: sistolikCheck.message });
        }

        const diastolikCheck = validatePositiveInt(diastolikVal, 'Tekanan darah diastolik', 20, 200);
        if (!diastolikCheck.valid) {
            return res.status(400).json({ status: 'error', message: diastolikCheck.message });
        }

        const gulaCheck = validatePositiveInt(gulaVal, 'Kadar gula darah', 20, 1000);
        if (!gulaCheck.valid) {
            return res.status(400).json({ status: 'error', message: gulaCheck.message });
        }

        const vitalUpdated =
            tensi_sistolik !== undefined ||
            tensi_diastolik !== undefined ||
            gula_darah !== undefined;

        let finalTanggalPeriksa = current.tanggal_periksa
            ? current.tanggal_periksa.toISOString().slice(0, 10)
            : null;

        if (tanggal_periksa !== undefined) {
            finalTanggalPeriksa = tanggal_periksa ? String(tanggal_periksa).trim() : null;
        } else if (vitalUpdated) {
            finalTanggalPeriksa = new Date().toISOString().slice(0, 10);
        }

        if (finalTanggalPeriksa && !DATE_REGEX.test(finalTanggalPeriksa)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_periksa harus YYYY-MM-DD.'
            });
        }

        const result = await pool.query(
            `UPDATE lansia
             SET nik = $1,
                 nama_lengkap = $2,
                 tanggal_lahir = $3,
                 jenis_kelamin = $4,
                 alamat = $5,
                 tensi_sistolik = $6,
                 tensi_diastolik = $7,
                 gula_darah = $8,
                 tanggal_periksa = $9,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id_lansia = $10
             RETURNING id_lansia, nik, nama_lengkap, TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                       jenis_kelamin, alamat, tensi_sistolik, tensi_diastolik, gula_darah,
                       TO_CHAR(tanggal_periksa, 'YYYY-MM-DD') AS tanggal_periksa, id_akun`,
            [
                cleanNik,
                String(nama_lengkap).trim(),
                finalTanggalLahir,
                cleanGender,
                String(alamat).trim(),
                sistolikCheck.value,
                diastolikCheck.value,
                gulaCheck.value,
                finalTanggalPeriksa,
                id
            ]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Data peserta lansia berhasil diperbarui.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function updatePemeriksaanVital(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID peserta lansia tidak valid.'
            });
        }

        const { tensi_sistolik, tensi_diastolik, gula_darah, tanggal_periksa } = req.body || {};

        if (tensi_sistolik === undefined || tensi_diastolik === undefined || gula_darah === undefined) {
            return res.status(400).json({
                status: 'error',
                message: 'Nilai tensi_sistolik, tensi_diastolik, dan gula_darah wajib diisi.'
            });
        }

        const sistolikCheck = validatePositiveInt(tensi_sistolik, 'Tekanan darah sistolik', 40, 300);
        if (!sistolikCheck.valid || sistolikCheck.value === null) {
            return res.status(400).json({
                status: 'error',
                message: sistolikCheck.message || 'Tekanan darah sistolik wajib diisi.'
            });
        }

        const diastolikCheck = validatePositiveInt(tensi_diastolik, 'Tekanan darah diastolik', 20, 200);
        if (!diastolikCheck.valid || diastolikCheck.value === null) {
            return res.status(400).json({
                status: 'error',
                message: diastolikCheck.message || 'Tekanan darah diastolik wajib diisi.'
            });
        }

        const gulaCheck = validatePositiveInt(gula_darah, 'Kadar gula darah', 20, 1000);
        if (!gulaCheck.valid || gulaCheck.value === null) {
            return res.status(400).json({
                status: 'error',
                message: gulaCheck.message || 'Kadar gula darah wajib diisi.'
            });
        }

        const cleanTanggalPeriksa = tanggal_periksa
            ? String(tanggal_periksa).trim()
            : new Date().toISOString().slice(0, 10);

        if (!DATE_REGEX.test(cleanTanggalPeriksa)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_periksa harus YYYY-MM-DD.'
            });
        }

        const result = await pool.query(
            `UPDATE lansia
             SET tensi_sistolik = $1,
                 tensi_diastolik = $2,
                 gula_darah = $3,
                 tanggal_periksa = $4,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id_lansia = $5
             RETURNING id_lansia, nik, nama_lengkap, TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                       jenis_kelamin, alamat, tensi_sistolik, tensi_diastolik, gula_darah,
                       TO_CHAR(tanggal_periksa, 'YYYY-MM-DD') AS tanggal_periksa, id_akun`,
            [
                sistolikCheck.value,
                diastolikCheck.value,
                gulaCheck.value,
                cleanTanggalPeriksa,
                id
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Parameter kesehatan vital berhasil diperbarui.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function deleteLansia(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID peserta lansia tidak valid.'
            });
        }

        const result = await pool.query(
            'DELETE FROM lansia WHERE id_lansia = $1 RETURNING id_lansia, nama_lengkap',
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Data peserta lansia berhasil dihapus.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllLansia,
    getLansiaById,
    createLansia,
    updateLansia,
    updatePemeriksaanVital,
    deleteLansia
};
