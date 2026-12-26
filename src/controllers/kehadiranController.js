const { Op } = require('sequelize');
const { Kehadiran, Lansia, Jadwal } = require('../models');

const VALID_STATUS = ['Hadir', 'Izin', 'Tidak Hadir'];

const KEHADIRAN_ATTRIBUTES = [
    'id_kehadiran',
    'id_lansia',
    'id_jadwal',
    'status_hadir',
    'catatan',
    'id_akun',
    'created_at',
    'updated_at'
];

const KEHADIRAN_INCLUDE = [
    { model: Lansia, as: 'lansia', attributes: ['id_lansia', 'nik', 'nama_lengkap', 'jenis_kelamin'] },
    { model: Jadwal, as: 'jadwal', attributes: ['id_jadwal', 'nama_kegiatan', 'tanggal', 'waktu', 'lokasi'] }
];

function normalizeOptionalString(value) {
    if (value === undefined || value === null) return null;
    const trimmed = String(value).trim();
    return trimmed === '' ? null : trimmed;
}

function parsePositiveInt(value, fieldName) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
        return { valid: false, message: `${fieldName} tidak valid.` };
    }
    return { valid: true, value: id };
}

async function getAllKehadiran(req, res, next) {
    try {
        const rawSearch = req.query.search ?? req.query.q;
        const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';
        const rawStatus = req.query.status_hadir;
        const statusHadir = typeof rawStatus === 'string' ? rawStatus.trim() : '';
        const rawJadwal = req.query.id_jadwal;
        const rawLansia = req.query.id_lansia;

        const where = {};

        if (statusHadir) {
            if (!VALID_STATUS.includes(statusHadir)) {
                return res.status(400).json({
                    status: 'error',
                    message: "Filter status_hadir harus bernilai 'Hadir', 'Izin', atau 'Tidak Hadir'."
                });
            }
            where.status_hadir = statusHadir;
        }

        if (rawJadwal !== undefined && rawJadwal !== '') {
            const parsed = parsePositiveInt(rawJadwal, 'Filter id_jadwal');
            if (!parsed.valid) {
                return res.status(400).json({ status: 'error', message: parsed.message });
            }
            where.id_jadwal = parsed.value;
        }

        if (rawLansia !== undefined && rawLansia !== '') {
            const parsed = parsePositiveInt(rawLansia, 'Filter id_lansia');
            if (!parsed.valid) {
                return res.status(400).json({ status: 'error', message: parsed.message });
            }
            where.id_lansia = parsed.value;
        }

        if (search) {
            const pattern = `%${search}%`;
            where[Op.or] = [
                { status_hadir: { [Op.iLike]: pattern } },
                { catatan: { [Op.iLike]: pattern } },
                { '$lansia.nama_lengkap$': { [Op.iLike]: pattern } },
                { '$lansia.nik$': { [Op.iLike]: pattern } },
                { '$jadwal.nama_kegiatan$': { [Op.iLike]: pattern } }
            ];
        }

        const rows = await Kehadiran.findAll({
            where,
            attributes: KEHADIRAN_ATTRIBUTES,
            include: KEHADIRAN_INCLUDE,
            subQuery: false,
            order: [['id_kehadiran', 'DESC']]
        });

        return res.status(200).json({
            status: 'success',
            data: rows
        });
    } catch (err) {
        next(err);
    }
}

async function getKehadiranById(req, res, next) {
    try {
        const parsed = parsePositiveInt(req.params.id, 'ID kehadiran');
        if (!parsed.valid) {
            return res.status(400).json({ status: 'error', message: parsed.message });
        }

        const kehadiran = await Kehadiran.findByPk(parsed.value, {
            attributes: KEHADIRAN_ATTRIBUTES,
            include: KEHADIRAN_INCLUDE
        });

        if (!kehadiran) {
            return res.status(404).json({
                status: 'error',
                message: 'Data kehadiran tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: kehadiran
        });
    } catch (err) {
        next(err);
    }
}

async function createKehadiran(req, res, next) {
    try {
        const { id_lansia, id_jadwal, status_hadir, catatan } = req.body || {};

        if (id_lansia === undefined || id_lansia === null || id_jadwal === undefined || id_jadwal === null) {
            return res.status(400).json({
                status: 'error',
                message: 'Kolom wajib (id_lansia, id_jadwal) harus diisi.'
            });
        }

        const parsedLansia = parsePositiveInt(id_lansia, 'id_lansia');
        if (!parsedLansia.valid) {
            return res.status(400).json({ status: 'error', message: parsedLansia.message });
        }

        const parsedJadwal = parsePositiveInt(id_jadwal, 'id_jadwal');
        if (!parsedJadwal.valid) {
            return res.status(400).json({ status: 'error', message: parsedJadwal.message });
        }

        const cleanStatus = status_hadir !== undefined ? String(status_hadir).trim() : 'Hadir';
        if (!VALID_STATUS.includes(cleanStatus)) {
            return res.status(400).json({
                status: 'error',
                message: "status_hadir harus bernilai 'Hadir', 'Izin', atau 'Tidak Hadir'."
            });
        }

        const cleanCatatan = normalizeOptionalString(catatan);

        const [lansia, jadwal] = await Promise.all([
            Lansia.findByPk(parsedLansia.value),
            Jadwal.findByPk(parsedJadwal.value)
        ]);

        if (!lansia) {
            return res.status(404).json({
                status: 'error',
                message: `Data lansia dengan ID ${parsedLansia.value} tidak ditemukan.`
            });
        }

        if (!jadwal) {
            return res.status(404).json({
                status: 'error',
                message: `Data jadwal dengan ID ${parsedJadwal.value} tidak ditemukan.`
            });
        }

        const duplicate = await Kehadiran.findOne({
            where: { id_lansia: parsedLansia.value, id_jadwal: parsedJadwal.value }
        });

        if (duplicate) {
            return res.status(409).json({
                status: 'error',
                message: 'Kehadiran lansia pada jadwal kegiatan tersebut sudah tercatat.'
            });
        }

        const created = await Kehadiran.create({
            id_lansia: parsedLansia.value,
            id_jadwal: parsedJadwal.value,
            status_hadir: cleanStatus,
            catatan: cleanCatatan,
            id_akun: req.user ? req.user.user_id : null
        });

        const result = await Kehadiran.findByPk(created.id_kehadiran, {
            attributes: KEHADIRAN_ATTRIBUTES,
            include: KEHADIRAN_INCLUDE
        });

        return res.status(201).json({
            status: 'success',
            message: 'Data kehadiran berhasil dicatat.',
            data: result
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Kehadiran lansia pada jadwal kegiatan tersebut sudah tercatat.'
            });
        }
        next(err);
    }
}

async function updateKehadiran(req, res, next) {
    try {
        const parsedId = parsePositiveInt(req.params.id, 'ID kehadiran');
        if (!parsedId.valid) {
            return res.status(400).json({ status: 'error', message: parsedId.message });
        }

        const kehadiran = await Kehadiran.findByPk(parsedId.value);
        if (!kehadiran) {
            return res.status(404).json({
                status: 'error',
                message: 'Data kehadiran tidak ditemukan.'
            });
        }

        const { id_lansia, id_jadwal, status_hadir, catatan } = req.body || {};

        let nextLansiaId = kehadiran.id_lansia;
        if (id_lansia !== undefined && id_lansia !== null && id_lansia !== '') {
            const parsedLansia = parsePositiveInt(id_lansia, 'id_lansia');
            if (!parsedLansia.valid) {
                return res.status(400).json({ status: 'error', message: parsedLansia.message });
            }
            const lansia = await Lansia.findByPk(parsedLansia.value);
            if (!lansia) {
                return res.status(404).json({
                    status: 'error',
                    message: `Data lansia dengan ID ${parsedLansia.value} tidak ditemukan.`
                });
            }
            nextLansiaId = parsedLansia.value;
        }

        let nextJadwalId = kehadiran.id_jadwal;
        if (id_jadwal !== undefined && id_jadwal !== null && id_jadwal !== '') {
            const parsedJadwal = parsePositiveInt(id_jadwal, 'id_jadwal');
            if (!parsedJadwal.valid) {
                return res.status(400).json({ status: 'error', message: parsedJadwal.message });
            }
            const jadwal = await Jadwal.findByPk(parsedJadwal.value);
            if (!jadwal) {
                return res.status(404).json({
                    status: 'error',
                    message: `Data jadwal dengan ID ${parsedJadwal.value} tidak ditemukan.`
                });
            }
            nextJadwalId = parsedJadwal.value;
        }

        let nextStatus = kehadiran.status_hadir;
        if (status_hadir !== undefined) {
            const cleanStatus = String(status_hadir).trim();
            if (!VALID_STATUS.includes(cleanStatus)) {
                return res.status(400).json({
                    status: 'error',
                    message: "status_hadir harus bernilai 'Hadir', 'Izin', atau 'Tidak Hadir'."
                });
            }
            nextStatus = cleanStatus;
        }

        if (nextLansiaId !== kehadiran.id_lansia || nextJadwalId !== kehadiran.id_jadwal) {
            const duplicate = await Kehadiran.findOne({
                where: {
                    id_lansia: nextLansiaId,
                    id_jadwal: nextJadwalId,
                    id_kehadiran: { [Op.ne]: kehadiran.id_kehadiran }
                }
            });
            if (duplicate) {
                return res.status(409).json({
                    status: 'error',
                    message: 'Kehadiran lansia pada jadwal kegiatan tersebut sudah tercatat.'
                });
            }
        }

        const nextCatatan = catatan !== undefined ? normalizeOptionalString(catatan) : kehadiran.catatan;

        await kehadiran.update({
            id_lansia: nextLansiaId,
            id_jadwal: nextJadwalId,
            status_hadir: nextStatus,
            catatan: nextCatatan
        });

        const updated = await Kehadiran.findByPk(kehadiran.id_kehadiran, {
            attributes: KEHADIRAN_ATTRIBUTES,
            include: KEHADIRAN_INCLUDE
        });

        return res.status(200).json({
            status: 'success',
            message: 'Data kehadiran berhasil diperbarui.',
            data: updated
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Kehadiran lansia pada jadwal kegiatan tersebut sudah tercatat.'
            });
        }
        next(err);
    }
}

async function deleteKehadiran(req, res, next) {
    try {
        const parsedId = parsePositiveInt(req.params.id, 'ID kehadiran');
        if (!parsedId.valid) {
            return res.status(400).json({ status: 'error', message: parsedId.message });
        }

        const kehadiran = await Kehadiran.findByPk(parsedId.value);
        if (!kehadiran) {
            return res.status(404).json({
                status: 'error',
                message: 'Data kehadiran tidak ditemukan.'
            });
        }

        await kehadiran.destroy();

        return res.status(200).json({
            status: 'success',
            message: 'Data kehadiran berhasil dihapus.'
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllKehadiran,
    getKehadiranById,
    createKehadiran,
    updateKehadiran,
    deleteKehadiran
};
