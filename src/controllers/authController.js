const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const SALT_ROUNDS = 10;
const VALID_ROLES = ['Petugas', 'Keluarga'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateUsernameOrEmail(value) {
    const trimmed = value.trim();
    if (trimmed.includes('@')) {
        return EMAIL_REGEX.test(trimmed);
    }
    return trimmed.length >= 3 && !/\s/.test(trimmed);
}

function generateTokens(akun) {
    const payload = {
        user_id: akun.id_akun,
        username: akun.username,
        role: akun.role
    };

    const accessToken = jwt.sign(
        { ...payload, type: 'access' },
        JWT_SECRET,
        { expiresIn: '24h' }
    );

    const refreshToken = jwt.sign(
        { ...payload, type: 'refresh' },
        JWT_SECRET,
        { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
}

async function register(req, res, next) {
    try {
        const { nama_lengkap, username, password, role } = req.body || {};

        if (!nama_lengkap || !username || !password || !role) {
            return res.status(400).json({
                status: 'error',
                message: 'Semua kolom wajib (nama_lengkap, username, password, role) harus diisi.'
            });
        }

        const cleanNama = String(nama_lengkap).trim();
        const cleanUsername = String(username).trim();
        const cleanRole = String(role).trim();

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap tidak boleh kosong.'
            });
        }

        if (!validateUsernameOrEmail(cleanUsername)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format username atau email tidak valid.'
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({
                status: 'error',
                message: 'Kata sandi minimal terdiri dari 6 karakter.'
            });
        }

        if (!VALID_ROLES.includes(cleanRole)) {
            return res.status(400).json({
                status: 'error',
                message: "Peran harus bernilai 'Petugas' atau 'Keluarga'."
            });
        }

        const existing = await pool.query(
            'SELECT id_akun FROM akun WHERE LOWER(username) = LOWER($1)',
            [cleanUsername]
        );
        if (existing.rowCount > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Username atau email sudah terdaftar.'
            });
        }

        const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);
        const result = await pool.query(
            `INSERT INTO akun (nama_lengkap, username, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id_akun, nama_lengkap, username, role, created_at`,
            [cleanNama, cleanUsername, passwordHash, cleanRole]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Registrasi akun berhasil.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function login(req, res, next) {
    try {
        const { username, password } = req.body || {};

        if (!username || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Username/email dan kata sandi wajib diisi.'
            });
        }

        const result = await pool.query(
            'SELECT id_akun, nama_lengkap, username, password_hash, role FROM akun WHERE LOWER(username) = LOWER($1)',
            [String(username).trim()]
        );

        if (result.rowCount === 0) {
            return res.status(401).json({
                status: 'error',
                message: 'Username/email atau kata sandi tidak sesuai.'
            });
        }

        const akun = result.rows[0];
        const isMatch = await bcrypt.compare(String(password), akun.password_hash);

        if (!isMatch) {
            return res.status(401).json({
                status: 'error',
                message: 'Username/email atau kata sandi tidak sesuai.'
            });
        }

        const { accessToken, refreshToken } = generateTokens(akun);

        return res.status(200).json({
            status: 'success',
            message: 'Login berhasil.',
            token: accessToken,
            refresh_token: refreshToken,
            data: {
                id_akun: akun.id_akun,
                nama_lengkap: akun.nama_lengkap,
                username: akun.username,
                role: akun.role
            }
        });
    } catch (err) {
        next(err);
    }
}

async function refreshToken(req, res, next) {
    try {
        const { refresh_token } = req.body || {};
        if (!refresh_token) {
            return res.status(400).json({
                status: 'error',
                message: 'Refresh token wajib disertakan.'
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(refresh_token, JWT_SECRET);
        } catch {
            return res.status(401).json({
                status: 'error',
                message: 'Refresh token tidak valid atau telah kedaluwarsa.'
            });
        }

        if (decoded.type !== 'refresh') {
            return res.status(401).json({
                status: 'error',
                message: 'Jenis token tidak valid untuk refresh.'
            });
        }

        const result = await pool.query(
            'SELECT id_akun, nama_lengkap, username, role FROM akun WHERE id_akun = $1',
            [decoded.user_id]
        );

        if (result.rowCount === 0) {
            return res.status(401).json({
                status: 'error',
                message: 'Akun tidak ditemukan.'
            });
        }

        const tokens = generateTokens(result.rows[0]);
        return res.status(200).json({
            status: 'success',
            message: 'Token berhasil diperbarui.',
            token: tokens.accessToken,
            refresh_token: tokens.refreshToken
        });
    } catch (err) {
        next(err);
    }
}

async function getProfile(req, res, next) {
    try {
        const result = await pool.query(
            'SELECT id_akun, nama_lengkap, username, role, created_at FROM akun WHERE id_akun = $1',
            [req.user.user_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Profil akun tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function updateProfile(req, res, next) {
    try {
        const { nama_lengkap, username, password } = req.body || {};

        if (!nama_lengkap || !username) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap dan username wajib diisi.'
            });
        }

        const cleanNama = String(nama_lengkap).trim();
        const cleanUsername = String(username).trim();

        if (!validateUsernameOrEmail(cleanUsername)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format username atau email tidak valid.'
            });
        }

        const duplicate = await pool.query(
            'SELECT id_akun FROM akun WHERE LOWER(username) = LOWER($1) AND id_akun <> $2',
            [cleanUsername, req.user.user_id]
        );
        if (duplicate.rowCount > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Username atau email sudah digunakan oleh akun lain.'
            });
        }

        let result;
        if (password && String(password).trim() !== '') {
            if (String(password).length < 6) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Kata sandi baru minimal terdiri dari 6 karakter.'
                });
            }
            const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);
            result = await pool.query(
                `UPDATE akun
                 SET nama_lengkap = $1, username = $2, password_hash = $3
                 WHERE id_akun = $4
                 RETURNING id_akun, nama_lengkap, username, role`,
                [cleanNama, cleanUsername, passwordHash, req.user.user_id]
            );
        } else {
            result = await pool.query(
                `UPDATE akun
                 SET nama_lengkap = $1, username = $2
                 WHERE id_akun = $3
                 RETURNING id_akun, nama_lengkap, username, role`,
                [cleanNama, cleanUsername, req.user.user_id]
            );
        }

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Akun tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Profil akun berhasil diperbarui.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    register,
    login,
    refreshToken,
    getProfile,
    updateProfile
};
