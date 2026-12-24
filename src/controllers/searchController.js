const { Op, Sequelize } = require('sequelize');
const { Lansia, Jadwal, Perawat, Dokter, Kehadiran } = require('../models');

async function globalSearch(req, res, next) {
    try {
        const rawQuery = req.query.search ?? req.query.q;
        const q = typeof rawQuery === 'string' ? rawQuery.trim() : '';

        if (!q) {
            return res.status(400).json({
                status: 'error',
                message: 'Parameter pencarian (q atau search) wajib diisi.'
            });
        }

        const pattern = `%${q}%`;

        const [lansia, jadwal, perawat, dokter, kehadiran] = await Promise.all([
            Lansia.findAll({
                where: {
                    [Op.or]: [
                        { nama_lengkap: { [Op.iLike]: pattern } },
                        { nik: { [Op.iLike]: pattern } },
                        { alamat: { [Op.iLike]: pattern } }
                    ]
                },
                attributes: ['id_lansia', 'nik', 'nama_lengkap', 'jenis_kelamin'],
                limit: 20
            }),
            Jadwal.findAll({
                where: {
                    [Op.or]: [
                        { nama_kegiatan: { [Op.iLike]: pattern } },
                        { lokasi: { [Op.iLike]: pattern } },
                        Sequelize.where(
                            Sequelize.fn('TO_CHAR', Sequelize.col('Jadwal.tanggal'), 'YYYY-MM-DD'),
                            { [Op.iLike]: pattern }
                        )
                    ]
                },
                attributes: ['id_jadwal', 'nama_kegiatan', 'tanggal', 'waktu', 'lokasi'],
                limit: 20
            }),
            Perawat.findAll({
                where: {
                    [Op.or]: [
                        { nama_lengkap: { [Op.iLike]: pattern } },
                        { no_str: { [Op.iLike]: pattern } },
                        { spesialisasi: { [Op.iLike]: pattern } }
                    ]
                },
                attributes: ['id_perawat', 'nama_lengkap', 'no_str', 'spesialisasi', 'status_aktif'],
                limit: 20
            }),
            Dokter.findAll({
                where: {
                    [Op.or]: [
                        { nama_lengkap: { [Op.iLike]: pattern } },
                        { no_str: { [Op.iLike]: pattern } },
                        { spesialisasi: { [Op.iLike]: pattern } }
                    ]
                },
                attributes: ['id_dokter', 'nama_lengkap', 'no_str', 'spesialisasi', 'status_aktif'],
                limit: 20
            }),
            Kehadiran.findAll({
                include: [
                    { model: Lansia, as: 'lansia', attributes: ['id_lansia', 'nama_lengkap', 'nik'] },
                    { model: Jadwal, as: 'jadwal', attributes: ['id_jadwal', 'nama_kegiatan', 'tanggal'] }
                ],
                where: {
                    [Op.or]: [
                        { status_hadir: { [Op.iLike]: pattern } },
                        { catatan: { [Op.iLike]: pattern } },
                        { '$lansia.nama_lengkap$': { [Op.iLike]: pattern } },
                        { '$jadwal.nama_kegiatan$': { [Op.iLike]: pattern } }
                    ]
                },
                subQuery: false,
                limit: 20
            })
        ]);

        return res.status(200).json({
            status: 'success',
            keyword: q,
            data: { lansia, jadwal, perawat, dokter, kehadiran }
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { globalSearch };
