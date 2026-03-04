const express = require('express');
const router = express.Router();
const rsvpController = require('../controllers/rsvp.controller');

// POST /api/rsvp/:token
router.post('/:token', rsvpController.submitRSVP);

module.exports = router;
