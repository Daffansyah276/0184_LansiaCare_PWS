const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Kehadiran = sequelize.define(
    'Kehadiran',
    {
        id_kehadiran: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        id_lansia: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'lansia',
                key: 'id_lansia'
            }
        },
        id_jadwal: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'jadwal',
                key: 'id_jadwal'
            }
        },
        status_hadir: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: 'Hadir',
            validate: {
                isIn: [['Hadir', 'Izin', 'Tidak Hadir']]
            }
        },
        catatan: {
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
        }
    },
    {
        tableName: 'kehadiran',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                unique: true,
                fields: ['id_lansia', 'id_jadwal'],
                name: 'unique_kehadiran_lansia_jadwal'
            }
        ]
    }
);

module.exports = Kehadiran;
