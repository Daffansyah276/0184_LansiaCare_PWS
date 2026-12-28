const { Op } = require('sequelize');
const { Lansia, Perawat, Dokter } = require('../models');

const NIK_REGEX = /^\d{16}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function normalizeGender(value) {
    if (value === undefined || value === null) return null;
    const normalized = String(value)
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '');
    if (normalized === 'lakilaki') return 'Laki-laki';
    if (normalized === 'perempuan') return 'Perempuan';
    return null;
}

const LANSIA_ATTRIBUTES = [
    'id_lansia',
    'nik',
    'nama_lengkap',
    'tanggal_lahir',
    'jenis_kelamin',
    'alamat',
    'tensi_sistolik',
    'tensi_diastolik',
    'gula_darah',
    'tanggal_periksa',
    'id_akun',
    'id_perawat',
    'id_dokter'
];

const LANSIA_INCLUDE = [
    { model: Perawat, as: 'perawat', attributes: ['id_perawat', 'nama_lengkap', 'spesialisasi'] },
    { model: Dokter, as: 'dokter', attributes: ['id_dokter', 'nama_lengkap', 'spesialisasi'] }
];

function isValidDateString(dateStr) {
    if (!DATE_REGEX.test(dateStr)) return false;
    const [year, month, day] = dateStr.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
}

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

async function resolveOptionalFk(value, Model, fieldName) {
    if (value === undefined || value === null || value === '') {
        return { valid: true, value: null };
    }
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
        return { valid: false, status: 400, message: `${fieldName} tidak valid.` };
    }
    const found = await Model.findByPk(id);
    if (!found) {
        return { valid: false, status: 404, message: `Data ${fieldName.replace('id_', '')} dengan ID ${id} tidak ditemukan.` };
    }
    return { valid: true, value: id };
}

async function getAllLansia(req, res, next) {
    try {
        const rawSearch = req.query.search ?? req.query.q;
        const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';

        const where = search
            ? {
                  [Op.or]: [
                      { nama_lengkap: { [Op.iLike]: `%${search}%` } },
                      { nik: { [Op.iLike]: `%${search}%` } },
                      { alamat: { [Op.iLike]: `%${search}%` } }
                  ]
              }
            : {};

        const rows = await Lansia.findAll({
            where,
            attributes: LANSIA_ATTRIBUTES,
            include: LANSIA_INCLUDE,
            order: [['id_lansia', 'DESC']]
        });

        return res.status(200).json({
            status: 'success',
            data: rows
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

        const lansia = await Lansia.findByPk(id, {
            attributes: LANSIA_ATTRIBUTES,
            include: LANSIA_INCLUDE
        });

        if (!lansia) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: lansia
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
            tanggal_periksa,
            id_perawat,
            id_dokter
        } = req.body || {};

        if (!nik || !nama_lengkap || !tanggal_lahir || !jenis_kelamin || !alamat) {
            return res.status(400).json({
                status: 'error',
                message: 'Kolom wajib (nik, nama_lengkap, tanggal_lahir, jenis_kelamin, alamat) harus diisi.'
            });
        }

        const cleanNik = String(nik).trim();
        const cleanNama = String(nama_lengkap).trim();
        const cleanTglLahir = String(tanggal_lahir).trim();
        const cleanGender = normalizeGender(jenis_kelamin);
        const cleanAlamat = String(alamat).trim();

        if (!NIK_REGEX.test(cleanNik)) {
            return res.status(400).json({
                status: 'error',
                message: 'NIK harus terdiri dari tepat 16 digit angka.'
            });
        }

        if (!cleanNama || !cleanAlamat) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap dan alamat tidak boleh kosong.'
            });
        }

        if (!isValidDateString(cleanTglLahir)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_lahir harus YYYY-MM-DD yang valid.'
            });
        }

        if (!cleanGender) {
            return res.status(400).json({
                status: 'error',
                message: "jenis_kelamin harus bernilai 'Laki-laki' atau 'Perempuan'."
            });
        }

        const sistolik = validatePositiveInt(tensi_sistolik, 'tensi_sistolik', 50, 300);
        if (!sistolik.valid) return res.status(400).json({ status: 'error', message: sistolik.message });

        const diastolik = validatePositiveInt(tensi_diastolik, 'tensi_diastolik', 30, 200);
        if (!diastolik.valid) return res.status(400).json({ status: 'error', message: diastolik.message });

        const gula = validatePositiveInt(gula_darah, 'gula_darah', 20, 1000);
        if (!gula.valid) return res.status(400).json({ status: 'error', message: gula.message });

        let cleanTglPeriksa = null;
        if (tanggal_periksa !== undefined && tanggal_periksa !== null && String(tanggal_periksa).trim() !== '') {
            cleanTglPeriksa = String(tanggal_periksa).trim();
            if (!isValidDateString(cleanTglPeriksa)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Format tanggal_periksa harus YYYY-MM-DD yang valid.'
                });
            }
        }

        const perawatCheck = await resolveOptionalFk(id_perawat, Perawat, 'id_perawat');
        if (!perawatCheck.valid) {
            return res.status(perawatCheck.status).json({ status: 'error', message: perawatCheck.message });
        }

        const dokterCheck = await resolveOptionalFk(id_dokter, Dokter, 'id_dokter');
        if (!dokterCheck.valid) {
            return res.status(dokterCheck.status).json({ status: 'error', message: dokterCheck.message });
        }

        const existingNik = await Lansia.findOne({ where: { nik: cleanNik }, attributes: ['id_lansia'] });
        if (existingNik) {
            return res.status(409).json({
                status: 'error',
                message: 'NIK sudah terdaftar pada peserta lansia lain.'
            });
        }

        const created = await Lansia.create({
            nik: cleanNik,
            nama_lengkap: cleanNama,
            tanggal_lahir: cleanTglLahir,
            jenis_kelamin: cleanGender,
            alamat: cleanAlamat,
            tensi_sistolik: sistolik.value,
            tensi_diastolik: diastolik.value,
            gula_darah: gula.value,
            tanggal_periksa: cleanTglPeriksa,
            id_akun: req.user.user_id,
            id_perawat: perawatCheck.value,
            id_dokter: dokterCheck.value
        });

        const data = await Lansia.findByPk(created.id_lansia, {
            attributes: LANSIA_ATTRIBUTES,
            include: LANSIA_INCLUDE
        });

        return res.status(201).json({
            status: 'success',
            message: 'Data peserta lansia berhasil ditambahkan.',
            data
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'NIK sudah terdaftar pada peserta lansia lain.'
            });
        }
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

        const current = await Lansia.findByPk(id);
        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        const body = req.body || {};
        const cleanNik = body.nik !== undefined ? String(body.nik).trim() : current.nik;
        const cleanNama = body.nama_lengkap !== undefined ? String(body.nama_lengkap).trim() : current.nama_lengkap;
        const cleanTglLahir = body.tanggal_lahir !== undefined ? String(body.tanggal_lahir).trim() : current.tanggal_lahir;
        const cleanGender = body.jenis_kelamin !== undefined ? normalizeGender(body.jenis_kelamin) : current.jenis_kelamin;
        const cleanAlamat = body.alamat !== undefined ? String(body.alamat).trim() : current.alamat;

        if (!NIK_REGEX.test(cleanNik)) {
            return res.status(400).json({
                status: 'error',
                message: 'NIK harus terdiri dari tepat 16 digit angka.'
            });
        }

        if (!cleanNama || !cleanAlamat) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap dan alamat tidak boleh kosong.'
            });
        }

        if (!isValidDateString(cleanTglLahir)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal_lahir harus YYYY-MM-DD yang valid.'
            });
        }

        if (!cleanGender) {
            return res.status(400).json({
                status: 'error',
                message: "jenis_kelamin harus bernilai 'Laki-laki' atau 'Perempuan'."
            });
        }

        if (cleanNik !== current.nik) {
            const dup = await Lansia.findOne({
                where: { nik: cleanNik, id_lansia: { [Op.ne]: id } },
                attributes: ['id_lansia']
            });
            if (dup) {
                return res.status(409).json({
                    status: 'error',
                    message: 'NIK sudah digunakan oleh peserta lansia lain.'
                });
            }
        }

        const sistolik =
            body.tensi_sistolik !== undefined
                ? validatePositiveInt(body.tensi_sistolik, 'tensi_sistolik', 50, 300)
                : { valid: true, value: current.tensi_sistolik };
        if (!sistolik.valid) return res.status(400).json({ status: 'error', message: sistolik.message });

        const diastolik =
            body.tensi_diastolik !== undefined
                ? validatePositiveInt(body.tensi_diastolik, 'tensi_diastolik', 30, 200)
                : { valid: true, value: current.tensi_diastolik };
        if (!diastolik.valid) return res.status(400).json({ status: 'error', message: diastolik.message });

        const gula =
            body.gula_darah !== undefined
                ? validatePositiveInt(body.gula_darah, 'gula_darah', 20, 1000)
                : { valid: true, value: current.gula_darah };
        if (!gula.valid) return res.status(400).json({ status: 'error', message: gula.message });

        let cleanTglPeriksa = current.tanggal_periksa;
        if (body.tanggal_periksa !== undefined) {
            if (body.tanggal_periksa === null || String(body.tanggal_periksa).trim() === '') {
                cleanTglPeriksa = null;
            } else {
                const candidate = String(body.tanggal_periksa).trim();
                if (!isValidDateString(candidate)) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Format tanggal_periksa harus YYYY-MM-DD yang valid.'
                    });
                }
                cleanTglPeriksa = candidate;
            }
        }

        let newPerawatId = current.id_perawat;
        if (body.id_perawat !== undefined) {
            const perawatCheck = await resolveOptionalFk(body.id_perawat, Perawat, 'id_perawat');
            if (!perawatCheck.valid) {
                return res.status(perawatCheck.status).json({ status: 'error', message: perawatCheck.message });
            }
            newPerawatId = perawatCheck.value;
        }

        let newDokterId = current.id_dokter;
        if (body.id_dokter !== undefined) {
            const dokterCheck = await resolveOptionalFk(body.id_dokter, Dokter, 'id_dokter');
            if (!dokterCheck.valid) {
                return res.status(dokterCheck.status).json({ status: 'error', message: dokterCheck.message });
            }
            newDokterId = dokterCheck.value;
        }

        await current.update({
            nik: cleanNik,
            nama_lengkap: cleanNama,
            tanggal_lahir: cleanTglLahir,
            jenis_kelamin: cleanGender,
            alamat: cleanAlamat,
            tensi_sistolik: sistolik.value,
            tensi_diastolik: diastolik.value,
            gula_darah: gula.value,
            tanggal_periksa: cleanTglPeriksa,
            id_perawat: newPerawatId,
            id_dokter: newDokterId
        });

        const data = await Lansia.findByPk(id, {
            attributes: LANSIA_ATTRIBUTES,
            include: LANSIA_INCLUDE
        });

        return res.status(200).json({
            status: 'success',
            message: 'Data peserta lansia berhasil diperbarui.',
            data
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'NIK sudah digunakan oleh peserta lansia lain.'
            });
        }
        next(err);
    }
}

async function updatePemeriksaan(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID peserta lansia tidak valid.'
            });
        }

        const current = await Lansia.findByPk(id);
        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        const { tensi_sistolik, tensi_diastolik, gula_darah, tanggal_periksa } = req.body || {};

        if (
            tensi_sistolik === undefined &&
            tensi_diastolik === undefined &&
            gula_darah === undefined &&
            tanggal_periksa === undefined
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Minimal satu parameter pemeriksaan (tensi_sistolik, tensi_diastolik, gula_darah, atau tanggal_periksa) harus diisi.'
            });
        }

        const sistolik =
            tensi_sistolik !== undefined
                ? validatePositiveInt(tensi_sistolik, 'tensi_sistolik', 50, 300)
                : { valid: true, value: current.tensi_sistolik };
        if (!sistolik.valid) return res.status(400).json({ status: 'error', message: sistolik.message });

        const diastolik =
            tensi_diastolik !== undefined
                ? validatePositiveInt(tensi_diastolik, 'tensi_diastolik', 30, 200)
                : { valid: true, value: current.tensi_diastolik };
        if (!diastolik.valid) return res.status(400).json({ status: 'error', message: diastolik.message });

        const gula =
            gula_darah !== undefined
                ? validatePositiveInt(gula_darah, 'gula_darah', 20, 1000)
                : { valid: true, value: current.gula_darah };
        if (!gula.valid) return res.status(400).json({ status: 'error', message: gula.message });

        let cleanTglPeriksa = current.tanggal_periksa;
        if (tanggal_periksa !== undefined && tanggal_periksa !== null && String(tanggal_periksa).trim() !== '') {
            const candidate = String(tanggal_periksa).trim();
            if (!isValidDateString(candidate)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Format tanggal_periksa harus YYYY-MM-DD yang valid.'
                });
            }
            cleanTglPeriksa = candidate;
        } else if (!cleanTglPeriksa) {
            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            cleanTglPeriksa = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        }

        await current.update({
            tensi_sistolik: sistolik.value,
            tensi_diastolik: diastolik.value,
            gula_darah: gula.value,
            tanggal_periksa: cleanTglPeriksa
        });

        const data = await Lansia.findByPk(id, {
            attributes: LANSIA_ATTRIBUTES,
            include: LANSIA_INCLUDE
        });

        return res.status(200).json({
            status: 'success',
            message: 'Parameter pemeriksaan kesehatan lansia berhasil diperbarui.',
            data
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

        const current = await Lansia.findByPk(id, {
            attributes: ['id_lansia', 'nama_lengkap']
        });

        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data peserta lansia tidak ditemukan.'
            });
        }

        const deletedData = { id_lansia: current.id_lansia, nama_lengkap: current.nama_lengkap };
        await current.destroy();

        return res.status(200).json({
            status: 'success',
            message: 'Data peserta lansia berhasil dihapus.',
            data: deletedData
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
    updatePemeriksaan,
    deleteLansia
};
