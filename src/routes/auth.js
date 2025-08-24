// ========== src/routes/auth.js ==========
const express = require('express');
const router = express.Router();
const {
    register,
    login,
    getMe,
    updateDetails,
    updatePassword,
    forgotPassword,
    logout
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const {
    validateRegister,
    validateLogin,
    handleValidationErrors
} = require('../middleware/validation');

router.post('/register', validateRegister, handleValidationErrors, register);
router.post('/login', validateLogin, handleValidationErrors, login);
router.get('/me', protect, getMe);
router.put('/updatedetails', protect, updateDetails);
router.put('/updatepassword', protect, updatePassword);
router.post('/forgotpassword', forgotPassword);
router.post('/logout', protect, logout);

module.exports = router;