const express = require('express');
const router = express.Router();
const jadwalController = require('../controllers/jadwalController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticateToken);

router.get('/', jadwalController.getAllJadwal);
router.get('/:id', jadwalController.getJadwalById);
router.post('/', authorizeRoles('Petugas'), jadwalController.createJadwal);
router.put('/:id', authorizeRoles('Petugas'), jadwalController.updateJadwal);
router.delete('/:id', authorizeRoles('Petugas'), jadwalController.deleteJadwal);

module.exports = router;
