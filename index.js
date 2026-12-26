require('dotenv').config();
const app = require('./src/app');
const { sequelize } = require('./src/models');


const PORT = process.env.PORT || 3000;

sequelize
    .authenticate()
    .then(() => {
        console.log('Koneksi PostgreSQL via Sequelize berhasil.');
        app.listen(PORT, () => {
            console.log(`Server LansiaCare REST API berjalan di http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Gagal terhubung ke PostgreSQL via Sequelize:', err.message);
        process.exit(1);
    });
