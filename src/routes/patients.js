// ========== src/routes/patients.js ==========
const express = require('express');
const router = express.Router();
const {
    getPatients,
    getPatient,
    updatePatient,
    getMedicalHistory,
    addMedicalHistory
} = require('../controllers/patientController');
const { protect, authorize } = require('../middleware/auth');
const {
    validatePatientUpdate,
    validateObjectId,
    validatePagination,
    handleValidationErrors
} = require('../middleware/validation');

// All routes are protected
router.use(protect);

router.get('/', authorize('admin', 'doctor'), validatePagination, handleValidationErrors, getPatients);
router.get('/:id', validateObjectId('id'), handleValidationErrors, getPatient);
router.put('/:id', validatePatientUpdate, handleValidationErrors, updatePatient);
router.get('/:id/history', validateObjectId('id'), handleValidationErrors, getMedicalHistory);
router.post('/:id/history', authorize('doctor'), validateObjectId('id'), handleValidationErrors, addMedicalHistory);

module.exports = router;
