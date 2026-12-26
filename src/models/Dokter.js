const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Dokter = sequelize.define(
    'Dokter',
    {
        id_dokter: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        nama_lengkap: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        no_str: {
            type: DataTypes.STRING(50),
            allowNull: true,
            unique: true
        },
        spesialisasi: {
            type: DataTypes.STRING(100),
            allowNull: false,
            defaultValue: 'Dokter Umum'
        },
        no_telepon: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        jadwal_praktik: {
            type: DataTypes.STRING(150),
            allowNull: true
        },
        status_aktif: {
            type: DataTypes.STRING(15),
            allowNull: false,
            defaultValue: 'Aktif',
            validate: {
                isIn: [['Aktif', 'Nonaktif']]
            }
        },
        id_akun: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'akun',
                key: 'id_akun'
            }
        }
    },
    {
        tableName: 'dokter',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
);

module.exports = Dokter;
