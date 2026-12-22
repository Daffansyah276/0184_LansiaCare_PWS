const express = require('express');
const router = express.Router();
const lansiaController = require('../controllers/lansiaController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', lansiaController.getAllLansia);
router.get('/:id', lansiaController.getLansiaById);
router.post('/', requireRole('Petugas'), lansiaController.createLansia);
router.put('/:id', requireRole('Petugas'), lansiaController.updateLansia);
router.put('/:id/pemeriksaan', requireRole('Petugas'), lansiaController.updatePemeriksaanVital);
router.delete('/:id', requireRole('Petugas'), lansiaController.deleteLansia);

module.exports = router;
