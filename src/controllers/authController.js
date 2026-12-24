const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Op, Sequelize } = require('sequelize');
const { Akun } = require('../models');
const { JWT_SECRET, JWT_REFRESH_SECRET } = require('../middleware/authMiddleware');

const SALT_ROUNDS = 10;
const VALID_ROLES = ['Petugas', 'Keluarga'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ACCESS_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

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
        { expiresIn: ACCESS_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
        { ...payload, type: 'refresh' },
        JWT_REFRESH_SECRET,
        { expiresIn: REFRESH_EXPIRES_IN }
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

        const existing = await Akun.findOne({
            where: Sequelize.where(
                Sequelize.fn('LOWER', Sequelize.col('username')),
                cleanUsername.toLowerCase()
            ),
            attributes: ['id_akun']
        });

        if (existing) {
            return res.status(409).json({
                status: 'error',
                message: 'Username atau email sudah terdaftar.'
            });
        }

        const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);
        const created = await Akun.create({
            nama_lengkap: cleanNama,
            username: cleanUsername,
            password_hash: passwordHash,
            role: cleanRole
        });

        return res.status(201).json({
            status: 'success',
            message: 'Registrasi akun berhasil.',
            data: {
                id_akun: created.id_akun,
                nama_lengkap: created.nama_lengkap,
                username: created.username,
                role: created.role,
                created_at: created.created_at
            }
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Username atau email sudah terdaftar.'
            });
        }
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

        const akun = await Akun.findOne({
            where: Sequelize.where(
                Sequelize.fn('LOWER', Sequelize.col('username')),
                String(username).trim().toLowerCase()
            ),
            attributes: ['id_akun', 'nama_lengkap', 'username', 'password_hash', 'role']
        });

        if (!akun) {
            return res.status(401).json({
                status: 'error',
                message: 'Username/email atau kata sandi tidak sesuai.'
            });
        }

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
            decoded = jwt.verify(refresh_token, JWT_REFRESH_SECRET);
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

        const akun = await Akun.findByPk(decoded.user_id, {
            attributes: ['id_akun', 'nama_lengkap', 'username', 'role']
        });

        if (!akun) {
            return res.status(401).json({
                status: 'error',
                message: 'Akun tidak ditemukan.'
            });
        }

        const tokens = generateTokens(akun);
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
        const akun = await Akun.findByPk(req.user.user_id, {
            attributes: ['id_akun', 'nama_lengkap', 'username', 'role', 'created_at']
        });

        if (!akun) {
            return res.status(404).json({
                status: 'error',
                message: 'Profil akun tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: akun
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

        const akun = await Akun.findByPk(req.user.user_id);
        if (!akun) {
            return res.status(404).json({
                status: 'error',
                message: 'Akun tidak ditemukan.'
            });
        }

        const duplicate = await Akun.findOne({
            where: {
                [Op.and]: [
                    Sequelize.where(
                        Sequelize.fn('LOWER', Sequelize.col('username')),
                        cleanUsername.toLowerCase()
                    ),
                    { id_akun: { [Op.ne]: req.user.user_id } }
                ]
            },
            attributes: ['id_akun']
        });

        if (duplicate) {
            return res.status(409).json({
                status: 'error',
                message: 'Username atau email sudah digunakan oleh akun lain.'
            });
        }

        const updateData = {
            nama_lengkap: cleanNama,
            username: cleanUsername
        };

        if (password && String(password).trim() !== '') {
            if (String(password).length < 6) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Kata sandi baru minimal terdiri dari 6 karakter.'
                });
            }
            updateData.password_hash = await bcrypt.hash(String(password), SALT_ROUNDS);
        }

        await akun.update(updateData);

        return res.status(200).json({
            status: 'success',
            message: 'Profil akun berhasil diperbarui.',
            data: {
                id_akun: akun.id_akun,
                nama_lengkap: akun.nama_lengkap,
                username: akun.username,
                role: akun.role
            }
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                message: 'Username atau email sudah digunakan oleh akun lain.'
            });
        }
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
