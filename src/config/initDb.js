const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { sequelize } = require('../models');
require('dotenv').config();

async function ensureDatabaseExists() {
    if (process.env.DATABASE_URL) {
        return;
    }

    const dbName = process.env.DB_NAME || 'lansiacare_db';
    const client = new Client({
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: 'postgres',
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT) || 5432
    });

    await client.connect();
    try {
        const res = await client.query(
            'SELECT 1 FROM pg_database WHERE datname = $1',
            [dbName]
        );
        if (res.rowCount === 0) {
            await client.query(`CREATE DATABASE "${dbName}"`);
            console.log(`Database "${dbName}" berhasil dibuat.`);
        }
    } finally {
        await client.end();
    }
}

async function initDatabase() {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    const schemaPath = path.join(__dirname, '../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await sequelize.query(schemaSql);
    console.log('Skema tabel PostgreSQL LansiaCare siap digunakan.');
}

if (require.main === module) {
    initDatabase()
        .then(() => process.exit(0))
        .catch((err) => {
            console.error('Gagal inisialisasi database:', err.message);
            process.exit(1);
        });
}

module.exports = { initDatabase };
