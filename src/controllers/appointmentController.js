// ========== src/controllers/appointmentController.js ==========
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Schedule = require('../models/Schedule');
const User = require('../models/user');

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private
exports.getAppointments = async (req, res, next) => {
    try {
        const {
            doctorId,
            patientId,
            status,
            date,
            startDate,
            endDate,
            sort = '-date',
            page = 1,
            limit = 10
        } = req.query;

        // Строим фильтр на основе роли пользователя
        const filter = {};

        // Если пользователь - пациент, показываем только его записи
        if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user.id });
            if (!patient) {
                return res.status(404).json({
                    success: false,
                    message: 'Patient profile not found'
                });
            }
            filter.patient = patient._id;
        }

        // Если пользователь - доктор, показываем только его записи
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.id });
            if (!doctor) {
                return res.status(404).json({
                    success: false,
                    message: 'Doctor profile not found'
                });
            }
            filter.doctor = doctor._id;
        }

        // Админ может видеть все записи и применять фильтры
        if (req.user.role === 'admin') {
            if (doctorId) filter.doctor = doctorId;
            if (patientId) filter.patient = patientId;
        }

        if (status) {
            filter.status = status;
        }

        // Фильтр по дате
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
        }

        // Пагинация
        const pageNum = parseInt(page, 10);
        const limitNum = parseInt(limit, 10);
        const skip = (pageNum - 1) * limitNum;

        // Выполняем запрос
        const appointments = await Appointment.find(filter)
            .sort(sort)
            .limit(limitNum)
            .skip(skip);

        // Получаем общее количество
        const total = await Appointment.countDocuments(filter);

        res.status(200).json({
            success: true,
            count: appointments.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            data: appointments
        });
    } catch (error) {
        console.error('Get appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointments'
        });
    }
};

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
exports.getAppointment = async (req, res, next) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Проверяем права доступа
        let hasAccess = false;

        if (req.user.role === 'admin') {
            hasAccess = true;
        } else if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user.id });
            hasAccess = patient && appointment.patient._id.toString() === patient._id.toString();
        } else if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.id });
            hasAccess = doctor && appointment.doctor._id.toString() === doctor._id.toString();
        }

        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this appointment'
            });
        }

        res.status(200).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        console.error('Get appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointment'
        });
    }
};

// @desc    Create appointment
// @route   POST /api/appointments
// @access  Private
exports.createAppointment = async (req, res, next) => {
    try {
        const {
            doctorId,
            patientId,
            date,
            time,
            type,
            reason,
            symptoms
        } = req.body;

        // Получаем пациента
        let patient;
        if (patientId && req.user.role === 'admin') {
            patient = await Patient.findById(patientId);
        } else {
            patient = await Patient.findOne({ user: req.user.id });
        }

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Получаем доктора
        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Проверяем доступность доктора
        if (!doctor.isAvailable) {
            return res.status(400).json({
                success: false,
                message: 'Doctor is not available'
            });
        }

        // Проверяем конфликты времени
        const hasConflict = await Appointment.checkTimeConflict(doctorId, date, time);
        if (hasConflict) {
            return res.status(400).json({
                success: false,
                message: 'This time slot is already booked'
            });
        }

        // Вычисляем время окончания
        const [hours, minutes] = time.split(':').map(Number);
        const totalMinutes = hours * 60 + minutes + doctor.duration;
        const endHours = Math.floor(totalMinutes / 60);
        const endMinutes = totalMinutes % 60;
        const endTime = `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;

        // Создаем запись
        const appointment = await Appointment.create({
            patient: patient._id,
            doctor: doctorId,
            date,
            time,
            endTime,
            type: type || 'Первичный прием',
            reason,
            symptoms: symptoms || [],
            price: doctor.price,
            status: 'scheduled'
        });

        // Обновляем расписание доктора
        const appointmentDate = new Date(date);
        appointmentDate.setHours(0, 0, 0, 0);

        const schedule = await Schedule.findOne({
            doctor: doctorId,
            date: appointmentDate
        });

        if (schedule) {
            const slot = schedule.slots.find(s => s.time === time);
            if (slot) {
                slot.isAvailable = false;
                slot.appointment = appointment._id;
                schedule.bookedSlots++;
                schedule.availableSlots--;
                await schedule.save();
            }
        }

        // Обновляем счетчики
        patient.totalAppointments++;
        await patient.save();

        // Загружаем полные данные для ответа
        const populatedAppointment = await Appointment.findById(appointment._id);

        res.status(201).json({
            success: true,
            data: populatedAppointment
        });
    } catch (error) {
        console.error('Create appointment error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error creating appointment'
        });
    }
};

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private
exports.updateAppointment = async (req, res, next) => {
    try {
        let appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Проверяем права доступа
        let hasAccess = false;
        let isDoctor = false;

        if (req.user.role === 'admin') {
            hasAccess = true;
        } else if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.id });
            hasAccess = doctor && appointment.doctor._id.toString() === doctor._id.toString();
            isDoctor = true;
        } else if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user.id });
            hasAccess = patient && appointment.patient._id.toString() === patient._id.toString();
            // Пациенты могут только отменять записи
            if (hasAccess && req.body.status !== 'cancelled') {
                return res.status(403).json({
                    success: false,
                    message: 'Patients can only cancel appointments'
                });
            }
        }

        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this appointment'
            });
        }

        // Если доктор обновляет запись после приема
        if (isDoctor && req.body.status === 'completed') {
            // Разрешаем обновление медицинских данных
            const allowedFields = [
                'status', 'diagnosis', 'prescription',
                'labTests', 'notes', 'followUpDate', 'followUpNotes'
            ];

            Object.keys(req.body).forEach(key => {
                if (allowedFields.includes(key)) {
                    appointment[key] = req.body[key];
                }
            });

            // Обновляем счетчики доктора
            const doctor = await Doctor.findById(appointment.doctor);
            doctor.completedAppointments++;
            await doctor.save();
        } else {
            // Обычное обновление
            Object.assign(appointment, req.body);
        }

        // Если запись отменяется
        if (req.body.status === 'cancelled') {
            appointment.cancelledBy = req.user.role;
            appointment.cancellationDate = Date.now();
            appointment.cancellationReason = req.body.cancellationReason || 'No reason provided';

            // Освобождаем слот в расписании
            const appointmentDate = new Date(appointment.date);
            appointmentDate.setHours(0, 0, 0, 0);

            const schedule = await Schedule.findOne({
                doctor: appointment.doctor,
                date: appointmentDate
            });

            if (schedule) {
                const slot = schedule.slots.find(s =>
                    s.appointment && s.appointment.toString() === appointment._id.toString()
                );
                if (slot) {
                    slot.isAvailable = true;
                    slot.appointment = null;
                    schedule.bookedSlots--;
                    schedule.availableSlots++;
                    await schedule.save();
                }
            }
        }

        await appointment.save();

        // Загружаем обновленные данные
        appointment = await Appointment.findById(appointment._id);

        res.status(200).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        console.error('Update appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating appointment'
        });
    }
};

// @desc    Cancel appointment
// @route   DELETE /api/appointments/:id
// @access  Private
exports.cancelAppointment = async (req, res, next) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Проверяем, что запись еще не отменена
        if (appointment.status === 'cancelled') {
            return res.status(400).json({
                success: false,
                message: 'Appointment is already cancelled'
            });
        }

        // Проверяем права доступа
        let hasAccess = false;

        if (req.user.role === 'admin') {
            hasAccess = true;
        } else if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user.id });
            hasAccess = patient && appointment.patient._id.toString() === patient._id.toString();
        } else if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.id });
            hasAccess = doctor && appointment.doctor._id.toString() === doctor._id.toString();
        }

        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to cancel this appointment'
            });
        }

        // Отменяем запись
        appointment.status = 'cancelled';
        appointment.cancelledBy = req.user.role;
        appointment.cancellationDate = Date.now();
        appointment.cancellationReason = req.body.reason || 'No reason provided';

        await appointment.save();

        // Освобождаем слот в расписании
        const appointmentDate = new Date(appointment.date);
        appointmentDate.setHours(0, 0, 0, 0);

        const schedule = await Schedule.findOne({
            doctor: appointment.doctor,
            date: appointmentDate
        });

        if (schedule) {
            const slot = schedule.slots.find(s =>
                s.appointment && s.appointment.toString() === appointment._id.toString()
            );
            if (slot) {
                slot.isAvailable = true;
                slot.appointment = null;
                schedule.bookedSlots--;
                schedule.availableSlots++;
                await schedule.save();
            }
        }

        res.status(200).json({
            success: true,
            message: 'Appointment cancelled successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Cancel appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error cancelling appointment'
        });
    }
};

// @desc    Rate appointment
// @route   POST /api/appointments/:id/rate
// @access  Private/Patient
exports.rateAppointment = async (req, res, next) => {
    try {
        const { rating, review } = req.body;

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Проверяем, что пользователь - пациент этой записи
        const patient = await Patient.findOne({ user: req.user.id });
        if (!patient || appointment.patient._id.toString() !== patient._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Only the patient can rate this appointment'
            });
        }

        // Проверяем, что прием завершен
        if (appointment.status !== 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Can only rate completed appointments'
            });
        }

        // Проверяем, что еще не оценено
        if (appointment.rating) {
            return res.status(400).json({
                success: false,
                message: 'Appointment already rated'
            });
        }

        // Сохраняем оценку
        appointment.rating = rating;
        appointment.review = review;
        await appointment.save();

        // Обновляем рейтинг доктора
        const doctor = await Doctor.findById(appointment.doctor);
        const appointments = await Appointment.find({
            doctor: doctor._id,
            status: 'completed',
            rating: { $exists: true }
        });

        const totalRating = appointments.reduce((sum, app) => sum + app.rating, 0);
        doctor.rating = totalRating / appointments.length;
        doctor.reviewsCount = appointments.length;
        await doctor.save();

        res.status(200).json({
            success: true,
            message: 'Thank you for your feedback!',
            data: appointment
        });
    } catch (error) {
        console.error('Rate appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error rating appointment'
        });
    }
};