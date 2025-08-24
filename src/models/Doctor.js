// ========== src/models/Doctor.js ==========
const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    specialty: {
        type: String,
        required: [true, 'Specialty is required'],
        enum: [
            'Терапевт',
            'Кардиолог',
            'Невролог',
            'ЛОР',
            'Окулист',
            'Хирург',
            'Гинеколог',
            'Дерматолог',
            'Стоматолог',
            'Педиатр',
            'Эндокринолог',
            'Гастроэнтеролог'
        ]
    },
    experience: {
        type: Number,
        required: [true, 'Experience years is required'],
        min: 0
    },
    education: [{
        institution: String,
        degree: String,
        year: Number
    }],
    certificates: [{
        name: String,
        issuer: String,
        date: Date,
        image: String
    }],
    price: {
        type: Number,
        required: [true, 'Consultation price is required'],
        min: 0
    },
    duration: {
        type: Number,
        default: 30, // минуты
        min: 15
    },
    rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    reviewsCount: {
        type: Number,
        default: 0
    },
    about: {
        type: String,
        maxlength: 1000
    },
    languages: [{
        type: String
    }],
    workingDays: [{
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    }],
    workingHours: {
        start: {
            type: String,
            default: '09:00'
        },
        end: {
            type: String,
            default: '18:00'
        }
    },
    breakTime: {
        start: {
            type: String,
            default: '13:00'
        },
        end: {
            type: String,
            default: '14:00'
        }
    },
    isAvailable: {
        type: Boolean,
        default: true
    },
    totalPatients: {
        type: Number,
        default: 0
    },
    completedAppointments: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Индексы
doctorSchema.index({ specialty: 1 });
doctorSchema.index({ rating: -1 });
doctorSchema.index({ isAvailable: 1 });

// Популяция пользователя по умолчанию
doctorSchema.pre(/^find/, function (next) {
    this.populate({
        path: 'user',
        select: 'firstName lastName middleName email phone avatar'
    });
    next();
});

module.exports = mongoose.model('Doctor', doctorSchema);