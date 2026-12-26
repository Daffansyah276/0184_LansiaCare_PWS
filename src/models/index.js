const sequelize = require('../config/db');
const Akun = require('./Akun');
const Perawat = require('./Perawat');
const Dokter = require('./Dokter');
const Lansia = require('./Lansia');
const Jadwal = require('./Jadwal');
const Kehadiran = require('./Kehadiran');

// One-to-Many: Akun -> Lansia, Jadwal, Perawat, Dokter, Kehadiran
Akun.hasMany(Lansia, { foreignKey: 'id_akun', as: 'lansia' });
Lansia.belongsTo(Akun, { foreignKey: 'id_akun', as: 'akun', onDelete: 'SET NULL' });

Akun.hasMany(Jadwal, { foreignKey: 'id_akun', as: 'jadwal' });
Jadwal.belongsTo(Akun, { foreignKey: 'id_akun', as: 'akun', onDelete: 'SET NULL' });

Akun.hasMany(Perawat, { foreignKey: 'id_akun', as: 'perawat' });
Perawat.belongsTo(Akun, { foreignKey: 'id_akun', as: 'akun', onDelete: 'SET NULL' });

Akun.hasMany(Dokter, { foreignKey: 'id_akun', as: 'dokter' });
Dokter.belongsTo(Akun, { foreignKey: 'id_akun', as: 'akun', onDelete: 'SET NULL' });

Akun.hasMany(Kehadiran, { foreignKey: 'id_akun', as: 'kehadiran' });
Kehadiran.belongsTo(Akun, { foreignKey: 'id_akun', as: 'akun', onDelete: 'SET NULL' });

// One-to-Many: Perawat -> Lansia & Jadwal
Perawat.hasMany(Lansia, { foreignKey: 'id_perawat', as: 'lansia' });
Lansia.belongsTo(Perawat, { foreignKey: 'id_perawat', as: 'perawat', onDelete: 'SET NULL' });

Perawat.hasMany(Jadwal, { foreignKey: 'id_perawat', as: 'jadwal' });
Jadwal.belongsTo(Perawat, { foreignKey: 'id_perawat', as: 'perawat', onDelete: 'SET NULL' });

// One-to-Many: Dokter -> Lansia & Jadwal
Dokter.hasMany(Lansia, { foreignKey: 'id_dokter', as: 'lansia' });
Lansia.belongsTo(Dokter, { foreignKey: 'id_dokter', as: 'dokter', onDelete: 'SET NULL' });

Dokter.hasMany(Jadwal, { foreignKey: 'id_dokter', as: 'jadwal' });
Jadwal.belongsTo(Dokter, { foreignKey: 'id_dokter', as: 'dokter', onDelete: 'SET NULL' });

// Many-to-Many: Lansia <-> Jadwal melalui Kehadiran
Lansia.belongsToMany(Jadwal, {
    through: Kehadiran,
    foreignKey: 'id_lansia',
    otherKey: 'id_jadwal',
    as: 'jadwal_kegiatan'
});
Jadwal.belongsToMany(Lansia, {
    through: Kehadiran,
    foreignKey: 'id_jadwal',
    otherKey: 'id_lansia',
    as: 'peserta_lansia'
});

// Relasi langsung Kehadiran ke Lansia dan Jadwal (untuk eager loading)
Lansia.hasMany(Kehadiran, { foreignKey: 'id_lansia', as: 'kehadiran', onDelete: 'CASCADE' });
Kehadiran.belongsTo(Lansia, { foreignKey: 'id_lansia', as: 'lansia', onDelete: 'CASCADE' });

Jadwal.hasMany(Kehadiran, { foreignKey: 'id_jadwal', as: 'kehadiran', onDelete: 'CASCADE' });
Kehadiran.belongsTo(Jadwal, { foreignKey: 'id_jadwal', as: 'jadwal', onDelete: 'CASCADE' });

module.exports = {
    sequelize,
    Akun,
    Perawat,
    Dokter,
    Lansia,
    Jadwal,
    Kehadiran
};
