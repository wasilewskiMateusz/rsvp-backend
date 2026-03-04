const express = require('express');
const router = express.Router();
const invitationController = require('../controllers/invitation.controller');

// GET /api/invitation/:token
router.get('/:token', invitationController.getInvitationByToken);

// POST /api/invitation/:token/add-partner
router.post('/:token/add-partner', invitationController.addPartner);

// DELETE /api/invitation/:token/remove-partner/:guestId
router.delete('/:token/remove-partner/:guestId', invitationController.removePartner);

module.exports = router;