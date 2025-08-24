// ========== src/routes/doctors.js ==========
const express = require('express');
const router = express.Router();
const {
    getDoctors,
    getDoctor,
    createDoctor,
    updateDoctor,
    deleteDoctor,
    getDoctorSchedule,
    getAvailableSlots
} = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/auth');
const {
    validateDoctor,
    validateObjectId,
    validatePagination,
    handleValidationErrors
} = require('../middleware/validation');

// Public routes
router.get('/', validatePagination, handleValidationErrors, getDoctors);
router.get('/:id', validateObjectId('id'), handleValidationErrors, getDoctor);
router.get('/:id/schedule', validateObjectId('id'), handleValidationErrors, getDoctorSchedule);
router.get('/:id/available-slots', validateObjectId('id'), handleValidationErrors, getAvailableSlots);

// Protected routes
router.use(protect);

router.post('/', authorize('admin'), validateDoctor, handleValidationErrors, createDoctor);
router.put('/:id', authorize('admin', 'doctor'), validateObjectId('id'), handleValidationErrors, updateDoctor);
router.delete('/:id', authorize('admin'), validateObjectId('id'), handleValidationErrors, deleteDoctor);

module.exports = router;