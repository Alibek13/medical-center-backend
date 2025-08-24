const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    time: {
        type: String,
        required: true,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Time must be in HH:MM format']
    },
    endTime: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['Первичный прием', 'Повторный прием', 'Консультация', 'Процедура', 'Обследование'],
        default: 'Первичный прием'
    },
    status: {
        type: String,
        enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
        default: 'scheduled'
    },
    reason: {
        type: String,
        required: [true, 'Appointment reason is required'],
        maxlength: 500
    },
    symptoms: [{
        type: String
    }],
    diagnosis: {
        type: String,
        maxlength: 1000
    },
    prescription: [{
        medication: String,
        dosage: String,
        frequency: String,
        duration: String,
        notes: String
    }],
    labTests: [{
        name: String,
        status: {
            type: String,
            enum: ['ordered', 'completed', 'pending'],
            default: 'ordered'
        },
        results: String,
        date: Date
    }],
    notes: {
        type: String,
        maxlength: 2000
    },
    followUpDate: Date,
    followUpNotes: String,
    price: {
        type: Number,
        required: true
    },
    isPaid: {
        type: Boolean,
        default: false
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'card', 'insurance', 'online'],
        default: 'cash'
    },
    paymentDate: Date,
    cancelledBy: {
        type: String,
        enum: ['patient', 'doctor', 'admin', 'system']
    },
    cancellationReason: String,
    cancellationDate: Date,
    reminderSent: {
        type: Boolean,
        default: false
    },
    rating: {
        type: Number,
        min: 1,
        max: 5
    },
    review: {
        type: String,
        maxlength: 500
    }
}, {
    timestamps: true
});

// Индексы для оптимизации запросов
appointmentSchema.index({ patient: 1, date: -1 });
appointmentSchema.index({ doctor: 1, date: 1 });
appointmentSchema.index({ date: 1, time: 1 });
appointmentSchema.index({ status: 1 });

// Популяция связанных данных
appointmentSchema.pre(/^find/, function (next) {
    this.populate({
        path: 'patient',
        populate: {
            path: 'user',
            select: 'firstName lastName middleName phone email'
        }
    }).populate({
        path: 'doctor',
        populate: {
            path: 'user',
            select: 'firstName lastName middleName'
        },
        select: 'specialty price duration'
    });
    next();
});

// Метод для проверки конфликтов времени
appointmentSchema.statics.checkTimeConflict = async function (doctorId, date, time, excludeId = null) {
    const query = {
        doctor: doctorId,
        date: date,
        time: time,
        status: { $nin: ['cancelled', 'no-show'] }
    };

    if (excludeId) {
        query._id = { $ne: excludeId };
    }

    const conflict = await this.findOne(query);
    return !!conflict;
};

module.exports = mongoose.model('Appointment', appointmentSchema);