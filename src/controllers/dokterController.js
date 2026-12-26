const { Op } = require('sequelize');
const { Dokter } = require('../models');

const VALID_STATUS = ['Aktif', 'Nonaktif'];
const PHONE_REGEX = /^[0-9+\-\s()]{8,20}$/;

const DOKTER_ATTRIBUTES = [
    'id_dokter',
    'nama_lengkap',
    'no_str',
    'spesialisasi',
    'no_telepon',
    'jadwal_praktik',
    'status_aktif',
    'id_akun',
    'created_at',
    'updated_at'
];

function normalizeOptionalString(value) {
    if (value === undefined || value === null) return null;
    const trimmed = String(value).trim();
    return trimmed === '' ? null : trimmed;
}

async function getAllDokter(req, res, next) {
    try {
        const rawSearch = req.query.search ?? req.query.q;
        const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';
        const rawStatus = req.query.status_aktif;
        const statusAktif = typeof rawStatus === 'string' ? rawStatus.trim() : '';

        const where = {};

        if (statusAktif) {
            if (!VALID_STATUS.includes(statusAktif)) {
                return res.status(400).json({
                    status: 'error',
                    message: "Filter status_aktif harus bernilai 'Aktif' atau 'Nonaktif'."
                });
            }
            where.status_aktif = statusAktif;
        }

        if (search) {
            const pattern = `%${search}%`;
            where[Op.or] = [
                { nama_lengkap: { [Op.iLike]: pattern } },
                { no_str: { [Op.iLike]: pattern } },
                { spesialisasi: { [Op.iLike]: pattern } },
                { no_telepon: { [Op.iLike]: pattern } },
                { jadwal_praktik: { [Op.iLike]: pattern } }
            ];
        }

        const rows = await Dokter.findAll({
            where,
            attributes: DOKTER_ATTRIBUTES,
            order: [['id_dokter', 'DESC']]
        });

        return res.status(200).json({
            status: 'success',
            data: rows
        });
    } catch (err) {
        next(err);
    }
}

async function getDokterById(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID dokter tidak valid.'
            });
        }

        const dokter = await Dokter.findByPk(id, {
            attributes: DOKTER_ATTRIBUTES
        });

        if (!dokter) {
            return res.status(404).json({
                status: 'error',
                message: 'Data dokter tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: dokter
        });
    } catch (err) {
        next(err);
    }
}

async function createDokter(req, res, next) {
    try {
        const {
            nama_lengkap,
            no_str,
            spesialisasi,
            no_telepon,
            jadwal_praktik,
            status_aktif
        } = req.body || {};

        if (!nama_lengkap || !no_telepon) {
            return res.status(400).json({
                status: 'error',
                message: 'Kolom wajib (nama_lengkap, no_telepon) harus diisi.'
            });
        }

        const cleanNama = String(nama_lengkap).trim();
        const cleanNoStr = normalizeOptionalString(no_str);
        const cleanSpesialisasi = normalizeOptionalString(spesialisasi) || 'Dokter Umum';
        const cleanPhone = String(no_telepon).trim();
        const cleanJadwalPraktik = normalizeOptionalString(jadwal_praktik);
        const cleanStatus = status_aktif !== undefined ? String(status_aktif).trim() : 'Aktif';

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap dokter tidak boleh kosong.'
            });
        }

        if (!PHONE_REGEX.test(cleanPhone)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format no_telepon tidak valid (8–20 karakter angka/simbol telepon).'
            });
        }

        if (!VALID_STATUS.includes(cleanStatus)) {
            return res.status(400).json({
                status: 'error',
                message: "status_aktif harus bernilai 'Aktif' atau 'Nonaktif'."
            });
        }

        if (cleanNoStr) {
            const existing = await Dokter.findOne({
                where: { no_str: cleanNoStr },
                attributes: ['id_dokter']
            });
            if (existing) {
                return res.status(409).json({
                    status: 'error',
                    message: 'Nomor STR sudah terdaftar pada dokter lain.'
                });
            }
        }

        const created = await Dokter.create({
            nama_lengkap: cleanNama,
            no_str: cleanNoStr,
            spesialisasi: cleanSpesialisasi,
            no_telepon: cleanPhone,
            jadwal_praktik: cleanJadwalPraktik,
            status_aktif: cleanStatus,
            id_akun: req.user.user_id
        });

        return res.status(201).json({
            status: 'success',
            message: 'Data dokter berhasil ditambahkan.',
            data: created
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Nomor STR sudah terdaftar pada dokter lain.'
            });
        }
        next(err);
    }
}

async function updateDokter(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID dokter tidak valid.'
            });
        }

        const current = await Dokter.findByPk(id);
        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data dokter tidak ditemukan.'
            });
        }

        const body = req.body || {};
        const cleanNama = body.nama_lengkap !== undefined ? String(body.nama_lengkap).trim() : current.nama_lengkap;
        const cleanNoStr = body.no_str !== undefined ? normalizeOptionalString(body.no_str) : current.no_str;
        const cleanSpesialisasi =
            body.spesialisasi !== undefined
                ? normalizeOptionalString(body.spesialisasi) || 'Dokter Umum'
                : current.spesialisasi;
        const cleanPhone = body.no_telepon !== undefined ? String(body.no_telepon).trim() : current.no_telepon;
        const cleanJadwalPraktik =
            body.jadwal_praktik !== undefined
                ? normalizeOptionalString(body.jadwal_praktik)
                : current.jadwal_praktik;
        const cleanStatus = body.status_aktif !== undefined ? String(body.status_aktif).trim() : current.status_aktif;

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap dokter tidak boleh kosong.'
            });
        }

        if (!PHONE_REGEX.test(cleanPhone)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format no_telepon tidak valid (8–20 karakter angka/simbol telepon).'
            });
        }

        if (!VALID_STATUS.includes(cleanStatus)) {
            return res.status(400).json({
                status: 'error',
                message: "status_aktif harus bernilai 'Aktif' atau 'Nonaktif'."
            });
        }

        if (cleanNoStr && cleanNoStr !== current.no_str) {
            const duplicate = await Dokter.findOne({
                where: { no_str: cleanNoStr, id_dokter: { [Op.ne]: id } },
                attributes: ['id_dokter']
            });
            if (duplicate) {
                return res.status(409).json({
                    status: 'error',
                    message: 'Nomor STR sudah digunakan oleh dokter lain.'
                });
            }
        }

        await current.update({
            nama_lengkap: cleanNama,
            no_str: cleanNoStr,
            spesialisasi: cleanSpesialisasi,
            no_telepon: cleanPhone,
            jadwal_praktik: cleanJadwalPraktik,
            status_aktif: cleanStatus
        });

        return res.status(200).json({
            status: 'success',
            message: 'Data dokter berhasil diperbarui.',
            data: current
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Nomor STR sudah digunakan oleh dokter lain.'
            });
        }
        next(err);
    }
}

async function deleteDokter(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID dokter tidak valid.'
            });
        }

        const current = await Dokter.findByPk(id, {
            attributes: ['id_dokter', 'nama_lengkap']
        });

        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data dokter tidak ditemukan.'
            });
        }

        const deletedData = { id_dokter: current.id_dokter, nama_lengkap: current.nama_lengkap };
        await current.destroy();

        return res.status(200).json({
            status: 'success',
            message: 'Data dokter berhasil dihapus.',
            data: deletedData
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllDokter,
    getDokterById,
    createDokter,
    updateDokter,
    deleteDokter
};
