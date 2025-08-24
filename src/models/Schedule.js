// ========== src/models/Schedule.js ==========
const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    dayOfWeek: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        required: true
    },
    slots: [{
        time: {
            type: String,
            required: true
        },
        isAvailable: {
            type: Boolean,
            default: true
        },
        isBreak: {
            type: Boolean,
            default: false
        },
        appointment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Appointment',
            default: null
        }
    }],
    workingHours: {
        start: String,
        end: String
    },
    breakTime: {
        start: String,
        end: String
    },
    isHoliday: {
        type: Boolean,
        default: false
    },
    holidayName: String,
    totalSlots: {
        type: Number,
        default: 0
    },
    availableSlots: {
        type: Number,
        default: 0
    },
    bookedSlots: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Индексы
scheduleSchema.index({ doctor: 1, date: 1 }, { unique: true });
scheduleSchema.index({ date: 1 });

// Метод для генерации слотов
scheduleSchema.methods.generateSlots = function (duration = 30) {
    const slots = [];
    const startTime = this.workingHours.start;
    const endTime = this.workingHours.end;
    const breakStart = this.breakTime.start;
    const breakEnd = this.breakTime.end;

    let currentTime = startTime;

    while (currentTime < endTime) {
        const isBreakTime = currentTime >= breakStart && currentTime < breakEnd;

        slots.push({
            time: currentTime,
            isAvailable: !isBreakTime,
            isBreak: isBreakTime,
            appointment: null
        });

        // Добавляем duration минут
        const [hours, minutes] = currentTime.split(':').map(Number);
        const totalMinutes = hours * 60 + minutes + duration;
        const newHours = Math.floor(totalMinutes / 60);
        const newMinutes = totalMinutes % 60;

        currentTime = `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
    }

    this.slots = slots;
    this.totalSlots = slots.filter(s => !s.isBreak).length;
    this.availableSlots = slots.filter(s => s.isAvailable && !s.isBreak).length;
    this.bookedSlots = 0;

    return slots;
};