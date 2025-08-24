// ========== src/models/Patient.js ==========
const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    dateOfBirth: {
        type: Date,
        required: [true, 'Date of birth is required']
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other'],
        required: [true, 'Gender is required']
    },
    bloodType: {
        type: String,
        enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
        default: 'unknown'
    },
    allergies: [{
        type: String
    }],
    chronicDiseases: [{
        type: String
    }],
    medications: [{
        name: String,
        dosage: String,
        frequency: String,
        startDate: Date,
        endDate: Date
    }],
    emergencyContact: {
        name: String,
        relationship: String,
        phone: String
    },
    insuranceInfo: {
        provider: String,
        policyNumber: String,
        validUntil: Date
    },
    address: {
        street: String,
        city: String,
        region: String,
        postalCode: String,
        country: {
            type: String,
            default: 'Kazakhstan'
        }
    },
    medicalHistory: [{
        date: Date,
        diagnosis: String,
        treatment: String,
        doctor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Doctor'
        },
        notes: String
    }],
    totalAppointments: {
        type: Number,
        default: 0
    },
    missedAppointments: {
        type: Number,
        default: 0
    },
    notes: String
}, {
    timestamps: true
});

// Индексы
patientSchema.index({ user: 1 });

// Виртуальное поле для возраста
patientSchema.virtual('age').get(function () {
    if (!this.dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(this.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
});

// Популяция пользователя
patientSchema.pre(/^find/, function (next) {
    this.populate({
        path: 'user',
        select: 'firstName lastName middleName email phone avatar'
    });
    next();
});

module.exports = mongoose.model('Patient', patientSchema);