const { Op } = require('sequelize');
const { Perawat } = require('../models');

const VALID_STATUS = ['Aktif', 'Nonaktif'];
const PHONE_REGEX = /^[0-9+\-\s()]{8,20}$/;

const PERAWAT_ATTRIBUTES = [
    'id_perawat',
    'nama_lengkap',
    'no_str',
    'spesialisasi',
    'no_telepon',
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

async function getAllPerawat(req, res, next) {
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
                { no_telepon: { [Op.iLike]: pattern } }
            ];
        }

        const rows = await Perawat.findAll({
            where,
            attributes: PERAWAT_ATTRIBUTES,
            order: [['id_perawat', 'DESC']]
        });

        return res.status(200).json({
            status: 'success',
            data: rows
        });
    } catch (err) {
        next(err);
    }
}

async function getPerawatById(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID perawat tidak valid.'
            });
        }

        const perawat = await Perawat.findByPk(id, {
            attributes: PERAWAT_ATTRIBUTES
        });

        if (!perawat) {
            return res.status(404).json({
                status: 'error',
                message: 'Data perawat tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: perawat
        });
    } catch (err) {
        next(err);
    }
}

async function createPerawat(req, res, next) {
    try {
        const {
            nama_lengkap,
            no_str,
            spesialisasi,
            no_telepon,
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
        const cleanSpesialisasi = normalizeOptionalString(spesialisasi) || 'Keperawatan Geriatri';
        const cleanPhone = String(no_telepon).trim();
        const cleanStatus = status_aktif !== undefined ? String(status_aktif).trim() : 'Aktif';

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap perawat tidak boleh kosong.'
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
            const existing = await Perawat.findOne({
                where: { no_str: cleanNoStr },
                attributes: ['id_perawat']
            });
            if (existing) {
                return res.status(409).json({
                    status: 'error',
                    message: 'Nomor STR sudah terdaftar pada perawat lain.'
                });
            }
        }

        const created = await Perawat.create({
            nama_lengkap: cleanNama,
            no_str: cleanNoStr,
            spesialisasi: cleanSpesialisasi,
            no_telepon: cleanPhone,
            status_aktif: cleanStatus,
            id_akun: req.user.user_id
        });

        return res.status(201).json({
            status: 'success',
            message: 'Data perawat berhasil ditambahkan.',
            data: created
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Nomor STR sudah terdaftar pada perawat lain.'
            });
        }
        next(err);
    }
}

async function updatePerawat(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID perawat tidak valid.'
            });
        }

        const current = await Perawat.findByPk(id);
        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data perawat tidak ditemukan.'
            });
        }

        const body = req.body || {};
        const cleanNama = body.nama_lengkap !== undefined ? String(body.nama_lengkap).trim() : current.nama_lengkap;
        const cleanNoStr = body.no_str !== undefined ? normalizeOptionalString(body.no_str) : current.no_str;
        const cleanSpesialisasi =
            body.spesialisasi !== undefined
                ? normalizeOptionalString(body.spesialisasi) || 'Keperawatan Geriatri'
                : current.spesialisasi;
        const cleanPhone = body.no_telepon !== undefined ? String(body.no_telepon).trim() : current.no_telepon;
        const cleanStatus = body.status_aktif !== undefined ? String(body.status_aktif).trim() : current.status_aktif;

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap perawat tidak boleh kosong.'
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
            const duplicate = await Perawat.findOne({
                where: { no_str: cleanNoStr, id_perawat: { [Op.ne]: id } },
                attributes: ['id_perawat']
            });
            if (duplicate) {
                return res.status(409).json({
                    status: 'error',
                    message: 'Nomor STR sudah digunakan oleh perawat lain.'
                });
            }
        }

        await current.update({
            nama_lengkap: cleanNama,
            no_str: cleanNoStr,
            spesialisasi: cleanSpesialisasi,
            no_telepon: cleanPhone,
            status_aktif: cleanStatus
        });

        return res.status(200).json({
            status: 'success',
            message: 'Data perawat berhasil diperbarui.',
            data: current
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Nomor STR sudah digunakan oleh perawat lain.'
            });
        }
        next(err);
    }
}

async function deletePerawat(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID perawat tidak valid.'
            });
        }

        const current = await Perawat.findByPk(id, {
            attributes: ['id_perawat', 'nama_lengkap']
        });

        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data perawat tidak ditemukan.'
            });
        }

        const deletedData = { id_perawat: current.id_perawat, nama_lengkap: current.nama_lengkap };
        await current.destroy();

        return res.status(200).json({
            status: 'success',
            message: 'Data perawat berhasil dihapus.',
            data: deletedData
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllPerawat,
    getPerawatById,
    createPerawat,
    updatePerawat,
    deletePerawat
};
