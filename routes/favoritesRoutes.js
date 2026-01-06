const express = require('express');
const router = express.Router();
const { validateFavorites } = require('../controllers/favoritesController');

/**
 * @route   POST /api/favorites/validate
 * @desc    Validate favorite product IDs and return product details
 * @access  Public (localStorage-based, no auth)
 */
router.post('/validate', validateFavorites);

module.exports = router;
