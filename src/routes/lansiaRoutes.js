const express = require('express');
const router = express.Router();
const {
    getAllLansia,
    getLansiaById,
    createLansia,
    updateLansia,
    updatePemeriksaan,
    deleteLansia
} = require('../controllers/lansiaController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', authenticateToken, getAllLansia);
router.get('/:id', authenticateToken, getLansiaById);
router.post('/', authenticateToken, authorizeRoles('Petugas'), createLansia);
router.put('/:id/pemeriksaan', authenticateToken, authorizeRoles('Petugas'), updatePemeriksaan);
router.put('/:id', authenticateToken, authorizeRoles('Petugas'), updateLansia);
router.delete('/:id', authenticateToken, authorizeRoles('Petugas'), deleteLansia);

module.exports = router;
