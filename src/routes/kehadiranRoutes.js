const express = require('express');
const router = express.Router();
const {
    getAllKehadiran,
    getKehadiranById,
    createKehadiran,
    updateKehadiran,
    deleteKehadiran
} = require('../controllers/kehadiranController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', authenticateToken, getAllKehadiran);
router.get('/:id', authenticateToken, getKehadiranById);
router.post('/', authenticateToken, authorizeRoles('Petugas'), createKehadiran);
router.put('/:id', authenticateToken, authorizeRoles('Petugas'), updateKehadiran);
router.delete('/:id', authenticateToken, authorizeRoles('Petugas'), deleteKehadiran);

module.exports = router;
