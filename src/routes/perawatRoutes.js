const express = require('express');
const router = express.Router();
const {
    getAllPerawat,
    getPerawatById,
    createPerawat,
    updatePerawat,
    deletePerawat
} = require('../controllers/perawatController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', authenticateToken, getAllPerawat);
router.get('/:id', authenticateToken, getPerawatById);
router.post('/', authenticateToken, authorizeRoles('Petugas'), createPerawat);
router.put('/:id', authenticateToken, authorizeRoles('Petugas'), updatePerawat);
router.delete('/:id', authenticateToken, authorizeRoles('Petugas'), deletePerawat);

module.exports = router;
