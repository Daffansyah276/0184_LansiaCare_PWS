const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Jadwal = sequelize.define(
    'Jadwal',
    {
        id_jadwal: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        nama_kegiatan: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        tanggal: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        waktu: {
            type: DataTypes.STRING(30),
            allowNull: false
        },
        lokasi: {
            type: DataTypes.STRING(150),
            allowNull: false
        },
        keterangan: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        id_akun: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'akun',
                key: 'id_akun'
            }
        },
        id_perawat: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'perawat',
                key: 'id_perawat'
            }
        },
        id_dokter: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'dokter',
                key: 'id_dokter'
            }
        }
    },
    {
        tableName: 'jadwal',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
);

module.exports = Jadwal;
