const express = require('express');
const router = express.Router();
const {
    getAllDokter,
    getDokterById,
    createDokter,
    updateDokter,
    deleteDokter
} = require('../controllers/dokterController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', authenticateToken, getAllDokter);
router.get('/:id', authenticateToken, getDokterById);
router.post('/', authenticateToken, authorizeRoles('Petugas'), createDokter);
router.put('/:id', authenticateToken, authorizeRoles('Petugas'), updateDokter);
router.delete('/:id', authenticateToken, authorizeRoles('Petugas'), deleteDokter);

module.exports = router;
