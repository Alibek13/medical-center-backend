// ========== src/controllers/scheduleController.js ==========
const Schedule = require('../models/Schedule');
const Doctor = require('../models/Doctor');

// @desc    Get doctor schedule
// @route   GET /api/schedule/doctor/:doctorId
// @access  Public
exports.getDoctorSchedule = async (req, res, next) => {
    try {
        const { date, startDate, endDate } = req.query;
        const doctorId = req.params.doctorId;

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        let filter = { doctor: doctorId };

        if (date) {
            const targetDate = new Date(date);
            targetDate.setHours(0, 0, 0, 0);
            const nextDay = new Date(targetDate);
            nextDay.setDate(nextDay.getDate() + 1);

            filter.date = {
                $gte: targetDate,
                $lt: nextDay
            };
        } else if (startDate && endDate) {
            filter.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        } else {
            // По умолчанию - текущая неделя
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
            message: 'Error fetching schedule'
        });
    }
};

// @desc    Create schedule
// @route   POST /api/schedule
// @access  Private/Admin or Doctor
exports.createSchedule = async (req, res, next) => {
    try {
        const { doctorId, date, workingHours, breakTime, isHoliday, holidayName } = req.body;

        // Проверяем права доступа
        let authorizedDoctorId = doctorId;
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.id });
            if (!doctor) {
                return res.status(404).json({
                    success: false,
                    message: 'Doctor profile not found'
                });
            }
            authorizedDoctorId = doctor._id;
        }

        // Проверяем существование доктора
        const doctor = await Doctor.findById(authorizedDoctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        const scheduleDate = new Date(date);
        scheduleDate.setHours(0, 0, 0, 0);
        const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][scheduleDate.getDay()];

        // Проверяем, не существует ли уже расписание на эту дату
        const existingSchedule = await Schedule.findOne({
            doctor: authorizedDoctorId,
            date: scheduleDate
        });

        if (existingSchedule) {
            return res.status(400).json({
                success: false,
                message: 'Schedule already exists for this date'
            });
        }

        // Создаем расписание
        const schedule = new Schedule({
            doctor: authorizedDoctorId,
            date: scheduleDate,
            dayOfWeek,
            workingHours: workingHours || doctor.workingHours,
            breakTime: breakTime || doctor.breakTime,
            isHoliday,
            holidayName
        });

        // Генерируем слоты, если это не выходной
        if (!isHoliday) {
            schedule.generateSlots(doctor.duration);
        }

        await schedule.save();

        res.status(201).json({
            success: true,
            data: schedule
        });
    } catch (error) {
        console.error('Create schedule error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating schedule'
        });
    }
};

// @desc    Update schedule
// @route   PUT /api/schedule/:id
// @access  Private/Admin or Doctor
exports.updateSchedule = async (req, res, next) => {
    try {
        let schedule = await Schedule.findById(req.params.id);

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: 'Schedule not found'
            });
        }

        // Проверяем права доступа
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.id });
            if (!doctor || schedule.doctor.toString() !== doctor._id.toString()) {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to update this schedule'
                });
            }
        }

        // Обновляем расписание
        schedule = await Schedule.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        res.status(200).json({
            success: true,
            data: schedule
        });
    } catch (error) {
        console.error('Update schedule error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating schedule'
        });
    }
};

// @desc    Generate weekly schedule for all doctors
// @route   POST /api/schedule/generate-weekly
// @access  Private/Admin
exports.generateWeeklySchedule = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.body;

        const start = new Date(startDate || Date.now());
        start.setHours(0, 0, 0, 0);

        const end = new Date(endDate || start);
        if (!endDate) {
            end.setDate(end.getDate() + 7);
        }

        // Получаем всех активных докторов
        const doctors = await Doctor.find({ isAvailable: true });

        let schedulesCreated = 0;
        const errors = [];

        for (const doctor of doctors) {
            let currentDate = new Date(start);

            while (currentDate < end) {
                const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][currentDate.getDay()];

                // Проверяем, работает ли доктор в этот день
                if (doctor.workingDays.includes(dayOfWeek)) {
                    // Проверяем, не существует ли уже расписание
                    const existingSchedule = await Schedule.findOne({
                        doctor: doctor._id,
                        date: currentDate
                    });

                    if (!existingSchedule) {
                        try {
                            const schedule = new Schedule({
                                doctor: doctor._id,
                                date: new Date(currentDate),
                                dayOfWeek,
                                workingHours: doctor.workingHours,
                                breakTime: doctor.breakTime
                            });

                            schedule.generateSlots(doctor.duration);
                            await schedule.save();
                            schedulesCreated++;
                        } catch (err) {
                            errors.push({
                                doctor: doctor._id,
                                date: currentDate,
                                error: err.message
                            });
                        }
                    }
                }

                currentDate.setDate(currentDate.getDate() + 1);
            }
        }

        res.status(200).json({
            success: true,
            message: `Generated ${schedulesCreated} schedules`,
            errors: errors.length > 0 ? errors : undefined
        });
    } catch (error) {
        console.error('Generate weekly schedule error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating weekly schedule'
        });
    }
};