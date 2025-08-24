// ========== src/routes/schedule.js ==========
const express = require('express');
const router = express.Router();
const {
    getDoctorSchedule,
    createSchedule,
    updateSchedule,
    generateWeeklySchedule
} = require('../controllers/scheduleController');
const { protect, authorize } = require('../middleware/auth');
const {
    validateObjectId,
    handleValidationErrors
} = require('../middleware/validation');

// Public routes
router.get('/doctor/:doctorId', validateObjectId('doctorId'), handleValidationErrors, getDoctorSchedule);

// Protected routes
router.use(protect);

router.post('/', authorize('admin', 'doctor'), createSchedule);
router.put('/:id', authorize('admin', 'doctor'), validateObjectId('id'), handleValidationErrors, updateSchedule);
router.post('/generate-weekly', authorize('admin'), generateWeeklySchedule);

module.exports = router;