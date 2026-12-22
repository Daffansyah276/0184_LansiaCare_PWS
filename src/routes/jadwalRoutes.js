const express = require('express');
const router = express.Router();
const jadwalController = require('../controllers/jadwalController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', jadwalController.getAllJadwal);
router.get('/:id', jadwalController.getJadwalById);
router.post('/', requireRole('Petugas'), jadwalController.createJadwal);
router.put('/:id', requireRole('Petugas'), jadwalController.updateJadwal);
router.delete('/:id', requireRole('Petugas'), jadwalController.deleteJadwal);

module.exports = router;
