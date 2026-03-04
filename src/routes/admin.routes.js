const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');

// GET /api/admin/:token
router.get('/:token', adminController.getAllResponses);

module.exports = router;
