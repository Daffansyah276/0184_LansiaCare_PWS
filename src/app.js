const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const lansiaRoutes = require('./routes/lansiaRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');
const perawatRoutes = require('./routes/perawatRoutes');
const dokterRoutes = require('./routes/dokterRoutes');
const kehadiranRoutes = require('./routes/kehadiranRoutes');
const searchRoutes = require('./routes/searchRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'LansiaCare REST API berjalan dengan baik.',
        version: '1.0.0'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/lansia', lansiaRoutes);
app.use('/api/jadwal', jadwalRoutes);
app.use('/api/perawat', perawatRoutes);
app.use('/api/dokter', dokterRoutes);
app.use('/api/kehadiran', kehadiranRoutes);
app.use('/api/search', searchRoutes);

app.use((req, res) => {
    res.status(404).json({
        status: 'error',
        message: 'Endpoint tidak ditemukan.'
    });
});

app.use((err, req, res, next) => {
    console.error('Server Error:', err);
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            status: 'error',
            message: 'Format JSON tidak valid.'
        });
    }
    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'Terjadi kesalahan internal pada server.'
    });
});

module.exports = app;
