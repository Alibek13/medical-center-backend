// ========== src/controllers/patientController.js ==========
const Patient = require('../models/Patient');
const User = require('../models/user');
const Appointment = require('../models/Appointment');

// @desc    Get all patients
// @route   GET /api/patients
// @access  Private/Admin
exports.getPatients = async (req, res, next) => {
    try {
        const {
            search,
            gender,
            bloodType,
            sort = '-createdAt',
            page = 1,
            limit = 10
        } = req.query;

        // Строим фильтр
        const filter = {};

        if (gender) {
            filter.gender = gender;
        }

        if (bloodType) {
            filter.bloodType = bloodType;
        }

        // Поиск по имени
        if (search) {
            const users = await User.find({
                $or: [
                    { firstName: { $regex: search, $options: 'i' } },
                    { lastName: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                    { phone: { $regex: search, $options: 'i' } }
                ],
                role: 'patient'
            }).select('_id');

            filter.user = { $in: users.map(u => u._id) };
        }

        // Пагинация
        const pageNum = parseInt(page, 10);
        const limitNum = parseInt(limit, 10);
        const skip = (pageNum - 1) * limitNum;

        // Выполняем запрос
        const patients = await Patient.find(filter)
            .sort(sort)
            .limit(limitNum)
            .skip(skip);

        // Получаем общее количество
        const total = await Patient.countDocuments(filter);

        res.status(200).json({
            success: true,
            count: patients.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            data: patients
        });
    } catch (error) {
        console.error('Get patients error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching patients'
        });
    }
};

// @desc    Get single patient
// @route   GET /api/patients/:id
// @access  Private/Admin or Patient owner
exports.getPatient = async (req, res, next) => {
    try {
        const patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Проверяем права доступа
        if (req.user.role !== 'admin' &&
            req.user.role !== 'doctor' &&
            patient.user._id.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this patient'
            });
        }

        // Получаем историю записей
        const appointments = await Appointment.find({
            patient: patient._id
        })
            .sort('-date')
            .limit(10)
            .populate('doctor');

        res.status(200).json({
            success: true,
            data: {
                patient,
                appointments
            }
        });
    } catch (error) {
        console.error('Get patient error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching patient'
        });
    }
};

// @desc    Update patient
// @route   PUT /api/patients/:id
// @access  Private/Admin or Patient owner
exports.updatePatient = async (req, res, next) => {
    try {
        let patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Проверяем права доступа
        if (req.user.role !== 'admin' && patient.user._id.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this patient'
            });
        }

        // Удаляем поля, которые не должны обновляться
        delete req.body.user;
        delete req.body.totalAppointments;
        delete req.body.missedAppointments;

        patient = await Patient.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        res.status(200).json({
            success: true,
            data: patient
        });
    } catch (error) {
        console.error('Update patient error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating patient'
        });
    }
};

// @desc    Get patient medical history
// @route   GET /api/patients/:id/history
// @access  Private/Admin, Doctor or Patient owner
exports.getMedicalHistory = async (req, res, next) => {
    try {
        const patient = await Patient.findById(req.params.id)
            .populate('medicalHistory.doctor');

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Проверяем права доступа
        if (req.user.role !== 'admin' &&
            req.user.role !== 'doctor' &&
            patient.user._id.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view medical history'
            });
        }

        res.status(200).json({
            success: true,
            data: patient.medicalHistory
        });
    } catch (error) {
        console.error('Get medical history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching medical history'
        });
    }
};

// @desc    Add medical history entry
// @route   POST /api/patients/:id/history
// @access  Private/Doctor
exports.addMedicalHistory = async (req, res, next) => {
    try {
        const patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Получаем доктора
        const doctor = await Doctor.findOne({ user: req.user.id });
        if (!doctor) {
            return res.status(403).json({
                success: false,
                message: 'Only doctors can add medical history'
            });
        }

        const historyEntry = {
            date: req.body.date || Date.now(),
            diagnosis: req.body.diagnosis,
            treatment: req.body.treatment,
            doctor: doctor._id,
            notes: req.body.notes
        };

        patient.medicalHistory.push(historyEntry);
        await patient.save();

        res.status(201).json({
            success: true,
            data: historyEntry
        });
    } catch (error) {
        console.error('Add medical history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding medical history'
        });
    }
};