const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'default_dev_jwt_secret';

/**
 * Middleware untuk memverifikasi Access Token JWT pada header Authorization: Bearer <token>
 * Mengembalikan 401 Unauthorized jika token tidak ada, tidak valid, atau kedaluwarsa.
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : null;

    if (!token) {
        return res.status(401).json({
            status: 'error',
            message: 'Akses ditolak. Token autentikasi tidak ditemukan.'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.type && decoded.type !== 'access') {
            return res.status(401).json({
                status: 'error',
                message: 'Token tidak valid untuk akses endpoint ini.'
            });
        }
        req.user = {
            user_id: decoded.user_id,
            username: decoded.username,
            role: decoded.role
        };
        next();
    } catch (err) {
        return res.status(401).json({
            status: 'error',
            message: err.name === 'TokenExpiredError'
                ? 'Sesi token telah kedaluwarsa. Silakan masuk kembali.'
                : 'Token autentikasi tidak valid.'
        });
    }
}

/**
 * Middleware Role-Based Access Control (RBAC).
 * Menolak permintaan dengan 403 Forbidden apabila peran pengguna tidak termasuk dalam allowedRoles.
 */
function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: 'Akses ditolak. Peran Anda tidak memiliki izin untuk melakukan operasi ini.'
            });
        }
        next();
    };
}

module.exports = {
    authenticateToken,
    requireRole,
    JWT_SECRET
};
