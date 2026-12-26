const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Akun = sequelize.define(
    'Akun',
    {
        id_akun: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        nama_lengkap: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        username: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        password_hash: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        role: {
            type: DataTypes.STRING(20),
            allowNull: false,
            validate: {
                isIn: [['Petugas', 'Keluarga']]
            }
        }
    },
    {
        tableName: 'akun',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    }
);

module.exports = Akun;
