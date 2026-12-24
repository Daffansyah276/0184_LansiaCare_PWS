const express = require('express');
const router = express.Router();
const { globalSearch } = require('../controllers/searchController');
const { authenticateToken } = require('../middleware/authMiddleware'); // ganti sesuai nama export aslimu

router.get('/', authenticateToken, globalSearch);

module.exports = router;
