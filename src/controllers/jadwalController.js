const { Op, Sequelize } = require('sequelize');
const { Jadwal, Perawat, Dokter } = require('../models');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const JADWAL_ATTRIBUTES = [
    'id_jadwal',
    'nama_kegiatan',
    'tanggal',
    'waktu',
    'lokasi',
    'keterangan',
    'id_akun',
    'id_perawat',
    'id_dokter'
];

const JADWAL_INCLUDE = [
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

async function getAllJadwal(req, res, next) {
    try {
        const rawSearch = req.query.search ?? req.query.q;
        const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';

        const where = search
            ? {
                  [Op.or]: [
                      { nama_kegiatan: { [Op.iLike]: `%${search}%` } },
                      { lokasi: { [Op.iLike]: `%${search}%` } },
                      Sequelize.where(
                          Sequelize.fn('TO_CHAR', Sequelize.col('Jadwal.tanggal'), 'YYYY-MM-DD'),
                          { [Op.iLike]: `%${search}%` }
                      )
                  ]
              }
            : {};

        const rows = await Jadwal.findAll({
            where,
            attributes: JADWAL_ATTRIBUTES,
            include: JADWAL_INCLUDE,
            order: [
                ['tanggal', 'ASC'],
                ['waktu', 'ASC']
            ]
        });

        return res.status(200).json({
            status: 'success',
            data: rows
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

        const jadwal = await Jadwal.findByPk(id, {
            attributes: JADWAL_ATTRIBUTES,
            include: JADWAL_INCLUDE
        });

        if (!jadwal) {
            return res.status(404).json({
                status: 'error',
                message: 'Data jadwal kegiatan tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: jadwal
        });
    } catch (err) {
        next(err);
    }
}

async function createJadwal(req, res, next) {
    try {
        const {
            nama_kegiatan,
            tanggal,
            waktu,
            lokasi,
            keterangan,
            id_perawat,
            id_dokter
        } = req.body || {};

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
        const cleanKeterangan =
            keterangan !== undefined && keterangan !== null
                ? String(keterangan).trim() || null
                : null;

        if (!cleanNama || !cleanWaktu || !cleanLokasi) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama kegiatan, waktu, dan lokasi tidak boleh kosong.'
            });
        }

        if (!isValidDateString(cleanTanggal)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal harus YYYY-MM-DD yang valid.'
            });
        }

        const perawatCheck = await resolveOptionalFk(id_perawat, Perawat, 'id_perawat');
        if (!perawatCheck.valid) {
            return res.status(perawatCheck.status).json({ status: 'error', message: perawatCheck.message });
        }

        const dokterCheck = await resolveOptionalFk(id_dokter, Dokter, 'id_dokter');
        if (!dokterCheck.valid) {
            return res.status(dokterCheck.status).json({ status: 'error', message: dokterCheck.message });
        }

        const created = await Jadwal.create({
            nama_kegiatan: cleanNama,
            tanggal: cleanTanggal,
            waktu: cleanWaktu,
            lokasi: cleanLokasi,
            keterangan: cleanKeterangan,
            id_akun: req.user.user_id,
            id_perawat: perawatCheck.value,
            id_dokter: dokterCheck.value
        });

        const data = await Jadwal.findByPk(created.id_jadwal, {
            attributes: JADWAL_ATTRIBUTES,
            include: JADWAL_INCLUDE
        });

        return res.status(201).json({
            status: 'success',
            message: 'Jadwal kegiatan Posyandu berhasil ditambahkan.',
            data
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

        const current = await Jadwal.findByPk(id);
        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data jadwal kegiatan tidak ditemukan.'
            });
        }

        const body = req.body || {};
        const cleanNama = body.nama_kegiatan !== undefined ? String(body.nama_kegiatan).trim() : current.nama_kegiatan;
        const cleanTanggal = body.tanggal !== undefined ? String(body.tanggal).trim() : current.tanggal;
        const cleanWaktu = body.waktu !== undefined ? String(body.waktu).trim() : current.waktu;
        const cleanLokasi = body.lokasi !== undefined ? String(body.lokasi).trim() : current.lokasi;
        const cleanKeterangan =
            body.keterangan !== undefined
                ? body.keterangan === null
                    ? null
                    : String(body.keterangan).trim() || null
                : current.keterangan;

        if (!cleanNama || !cleanWaktu || !cleanLokasi) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama kegiatan, waktu, dan lokasi tidak boleh kosong.'
            });
        }

        if (!isValidDateString(cleanTanggal)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format tanggal harus YYYY-MM-DD yang valid.'
            });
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
            nama_kegiatan: cleanNama,
            tanggal: cleanTanggal,
            waktu: cleanWaktu,
            lokasi: cleanLokasi,
            keterangan: cleanKeterangan,
            id_perawat: newPerawatId,
            id_dokter: newDokterId
        });

        const data = await Jadwal.findByPk(id, {
            attributes: JADWAL_ATTRIBUTES,
            include: JADWAL_INCLUDE
        });

        return res.status(200).json({
            status: 'success',
            message: 'Jadwal kegiatan Posyandu berhasil diperbarui.',
            data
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

        const current = await Jadwal.findByPk(id, {
            attributes: ['id_jadwal', 'nama_kegiatan']
        });

        if (!current) {
            return res.status(404).json({
                status: 'error',
                message: 'Data jadwal kegiatan tidak ditemukan.'
            });
        }

        const deletedData = { id_jadwal: current.id_jadwal, nama_kegiatan: current.nama_kegiatan };
        await current.destroy();

        return res.status(200).json({
            status: 'success',
            message: 'Jadwal kegiatan Posyandu berhasil dihapus.',
            data: deletedData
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
