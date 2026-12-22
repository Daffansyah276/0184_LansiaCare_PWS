require('dotenv').config();
const app = require('./src/app');
const { initDatabase } = require('./src/config/initDb');

const PORT = process.env.PORT || 3000;

initDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server LansiaCare REST API berjalan di http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Gagal menginisialisasi basis data PostgreSQL:', err);
        process.exit(1);
    });
