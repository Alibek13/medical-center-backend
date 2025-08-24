// ========== src/controllers/doctorController.js ==========
const Doctor = require('../models/Doctor');
const User = require('../models/user');
const Appointment = require('../models/Appointment');
const Schedule = require('../models/Schedule');

// @desc    Get all doctors
// @route   GET /api/doctors
// @access  Public
exports.getDoctors = async (req, res, next) => {
    try {
        // Параметры запроса
        const {
            specialty,
            isAvailable,
            minRating,
            search,
            sort = '-rating',
            page = 1,
            limit = 10
        } = req.query;

        // Строим фильтр
        const filter = {};

        if (specialty) {
            filter.specialty = specialty;
        }

        if (isAvailable !== undefined) {
            filter.isAvailable = isAvailable === 'true';
        }

        if (minRating) {
            filter.rating = { $gte: parseFloat(minRating) };
        }

        // Поиск по имени
        if (search) {
            const users = await User.find({
                $or: [
                    { firstName: { $regex: search, $options: 'i' } },
                    { lastName: { $regex: search, $options: 'i' } }
                ],
                role: 'doctor'
            }).select('_id');

            filter.user = { $in: users.map(u => u._id) };
        }

        // Пагинация
        const pageNum = parseInt(page, 10);
        const limitNum = parseInt(limit, 10);
        const skip = (pageNum - 1) * limitNum;

        // Выполняем запрос
        const doctors = await Doctor.find(filter)
            .sort(sort)
            .limit(limitNum)
            .skip(skip);

        // Получаем общее количество
        const total = await Doctor.countDocuments(filter);

        res.status(200).json({
            success: true,
            count: doctors.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            data: doctors
        });
    } catch (error) {
        console.error('Get doctors error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors'
        });
    }
};

// @desc    Get single doctor
// @route   GET /api/doctors/:id
// @access  Public
exports.getDoctor = async (req, res, next) => {
    try {
        const doctor = await Doctor.findById(req.params.id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Получаем статистику
        const stats = await Appointment.aggregate([
            {
                $match: {
                    doctor: doctor._id,
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    totalAppointments: { $sum: 1 },
                    avgRating: { $avg: '$rating' }
                }
            }
        ]);

        // Получаем последние отзывы
        const reviews = await Appointment.find({
            doctor: doctor._id,
            status: 'completed',
            rating: { $exists: true }
        })
            .select('rating review patient date')
            .sort('-date')
            .limit(5)
            .populate('patient', 'user')
            .lean();

        res.status(200).json({
            success: true,
            data: {
                doctor,
                stats: stats[0] || { totalAppointments: 0, avgRating: 0 },
                reviews
            }
        });
    } catch (error) {
        console.error('Get doctor error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching doctor'
        });
    }
};

// @desc    Create doctor
// @route   POST /api/doctors
// @access  Private/Admin
exports.createDoctor = async (req, res, next) => {
    try {
        const {
            userId,
            email,
            password,
            firstName,
            lastName,
            middleName,
            phone,
            ...doctorData
        } = req.body;

        let user;

        // Если userId предоставлен, используем существующего пользователя
        if (userId) {
            user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            // Обновляем роль на doctor
            user.role = 'doctor';
            await user.save();
        } else {
            // Создаем нового пользователя
            user = await User.create({
                email,
                password,
                firstName,
                lastName,
                middleName,
                phone,
                role: 'doctor'
            });
        }

        // Проверяем, не существует ли уже профиль доктора
        const existingDoctor = await Doctor.findOne({ user: user._id });
        if (existingDoctor) {
            return res.status(400).json({
                success: false,
                message: 'Doctor profile already exists for this user'
            });
        }

        // Создаем профиль доктора
        const doctor = await Doctor.create({
            user: user._id,
            ...doctorData
        });

        res.status(201).json({
            success: true,
            data: doctor
        });
    } catch (error) {
        console.error('Create doctor error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error creating doctor'
        });
    }
};

// @desc    Update doctor
// @route   PUT /api/doctors/:id
// @access  Private/Admin or Doctor owner
exports.updateDoctor = async (req, res, next) => {
    try {
        let doctor = await Doctor.findById(req.params.id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Проверяем права доступа
        if (req.user.role !== 'admin' && doctor.user.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this doctor'
            });
        }

        // Удаляем поля, которые не должны обновляться
        delete req.body.user;
        delete req.body.rating;
        delete req.body.reviewsCount;
        delete req.body.totalPatients;
        delete req.body.completedAppointments;

        doctor = await Doctor.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        res.status(200).json({
            success: true,
            data: doctor
        });
    } catch (error) {
        console.error('Update doctor error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating doctor'
        });
    }
};

// @desc    Delete doctor
// @route   DELETE /api/doctors/:id
// @access  Private/Admin
exports.deleteDoctor = async (req, res, next) => {
    try {
        const doctor = await Doctor.findById(req.params.id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Проверяем наличие будущих записей
        const futureAppointments = await Appointment.countDocuments({
            doctor: doctor._id,
            date: { $gte: new Date() },
            status: { $in: ['scheduled', 'confirmed'] }
        });

        if (futureAppointments > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete doctor with ${futureAppointments} upcoming appointments`
            });
        }

        // Удаляем профиль доктора
        await doctor.deleteOne();

        // Обновляем роль пользователя на patient
        await User.findByIdAndUpdate(doctor.user, { role: 'patient' });

        res.status(200).json({
            success: true,
            data: {}
        });
    } catch (error) {
        console.error('Delete doctor error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting doctor'
        });
    }
};

// @desc    Get doctor schedule
// @route   GET /api/doctors/:id/schedule
// @access  Public
exports.getDoctorSchedule = async (req, res, next) => {
    try {
        const { date, startDate, endDate } = req.query;
        const doctorId = req.params.id;

        // Проверяем существование доктора
        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        let filter = { doctor: doctorId };

        if (date) {
            // Конкретная дата
            const targetDate = new Date(date);
            targetDate.setHours(0, 0, 0, 0);
            const nextDay = new Date(targetDate);
            nextDay.setDate(nextDay.getDate() + 1);

            filter.date = {
                $gte: targetDate,
                $lt: nextDay
            };
        } else if (startDate && endDate) {
            // Диапазон дат
            filter.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        } else {
            // По умолчанию - следующие 7 дней
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const weekLater = new Date(today);
            weekLater.setDate(weekLater.getDate() + 7);

            filter.date = {
                $gte: today,
                $lt: weekLater
            };
        }

        const schedules = await Schedule.find(filter)
            .sort('date')
            .populate('slots.appointment');

        res.status(200).json({
            success: true,
            count: schedules.length,
            data: schedules
        });
    } catch (error) {
        console.error('Get doctor schedule error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching doctor schedule'
        });
    }
};

// @desc    Get doctor available slots
// @route   GET /api/doctors/:id/available-slots
// @access  Public
exports.getAvailableSlots = async (req, res, next) => {
    try {
        const { date } = req.query;
        const doctorId = req.params.id;

        if (!date) {
            return res.status(400).json({
                success: false,
                message: 'Date is required'
            });
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Получаем или создаем расписание на указанную дату
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);

        let schedule = await Schedule.findOne({
            doctor: doctorId,
            date: targetDate
        });

        if (!schedule) {
            // Создаем расписание на основе рабочих часов доктора
            const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][targetDate.getDay()];

            if (!doctor.workingDays.includes(dayOfWeek)) {
                return res.status(200).json({
                    success: true,
                    data: {
                        date: targetDate,
                        isWorkingDay: false,
                        slots: []
                    }
                });
            }

            schedule = new Schedule({
                doctor: doctorId,
                date: targetDate,
                dayOfWeek,
                workingHours: doctor.workingHours,
                breakTime: doctor.breakTime
            });

            schedule.generateSlots(doctor.duration);
            await schedule.save();
        }

        // Фильтруем только доступные слоты
        const availableSlots = schedule.slots.filter(slot =>
            slot.isAvailable && !slot.isBreak && !slot.appointment
        );

        res.status(200).json({
            success: true,
            data: {
                date: schedule.date,
                isWorkingDay: true,
                slots: availableSlots
            }
        });
    } catch (error) {
        console.error('Get available slots error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching available slots'
        });
    }
};