const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
    throw new Error('JWT_SECRET dan JWT_REFRESH_SECRET wajib diatur di file .env');
}

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'Akses ditolak. Token Bearer tidak ditemukan.'
        });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return res.status(401).json({
            status: 'error',
            message: 'Akses ditolak. Token kosong.'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.type !== 'access') {
            return res.status(401).json({
                status: 'error',
                message: 'Jenis token tidak valid untuk mengakses endpoint ini.'
            });
        }

        req.user = decoded;
        next();
    } catch (err) {
        const message =
            err.name === 'TokenExpiredError'
                ? 'Access token telah kedaluwarsa. Silakan perbarui menggunakan refresh token.'
                : 'Token tidak valid.';
        return res.status(401).json({
            status: 'error',
            message
        });
    }
}

function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Pengguna belum terautentikasi.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: `Akses ditolak. Endpoint ini hanya untuk peran: ${allowedRoles.join(', ')}.`
            });
        }

        next();
    };
}

module.exports = {
    JWT_SECRET,
    JWT_REFRESH_SECRET,
    authenticateToken,
    authorizeRoles
};
