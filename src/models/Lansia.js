const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Lansia = sequelize.define(
    'Lansia',
    {
        id_lansia: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        nik: {
            type: DataTypes.STRING(16),
            allowNull: false,
            unique: true
        },
        nama_lengkap: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        tanggal_lahir: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        jenis_kelamin: {
            type: DataTypes.STRING(15),
            allowNull: false,
            validate: {
                isIn: [['Laki-laki', 'Perempuan']]
            }
        },
        alamat: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        tensi_sistolik: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        tensi_diastolik: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        gula_darah: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        tanggal_periksa: {
            type: DataTypes.DATEONLY,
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
        tableName: 'lansia',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
);

module.exports = Lansia;
