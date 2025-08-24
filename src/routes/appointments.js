// ========== src/routes/appointments.js ==========
const express = require('express');
const router = express.Router();
const {
    getAppointments,
    getAppointment,
    createAppointment,
    updateAppointment,
    cancelAppointment,
    rateAppointment
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/auth');
const {
    validateAppointment,
    validateAppointmentUpdate,
    validateObjectId,
    validatePagination,
    handleValidationErrors
} = require('../middleware/validation');

// All routes are protected
router.use(protect);

router.get('/', validatePagination, handleValidationErrors, getAppointments);
router.post('/', validateAppointment, handleValidationErrors, createAppointment);
router.get('/:id', validateObjectId('id'), handleValidationErrors, getAppointment);
router.put('/:id', validateAppointmentUpdate, handleValidationErrors, updateAppointment);
router.delete('/:id', validateObjectId('id'), handleValidationErrors, cancelAppointment);
router.post('/:id/rate', validateObjectId('id'), handleValidationErrors, rateAppointment);

module.exports = router;