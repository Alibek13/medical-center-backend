// ========== src/middleware/validation.js ==========
const { validationResult } = require('express-validator');
const { body, param, query } = require('express-validator');

// Обработка результатов валидации
exports.handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(err => ({
                field: err.param,
                message: err.msg
            }))
        });
    }
    next();
};

// Валидация регистрации
exports.validateRegister = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required')
        .isLength({ min: 2, max: 50 })
        .withMessage('First name must be between 2 and 50 characters'),
    body('lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required')
        .isLength({ min: 2, max: 50 })
        .withMessage('Last name must be between 2 and 50 characters'),
    body('phone')
        .matches(/^\+?7\d{10}$/)
        .withMessage('Please provide a valid phone number'),
    body('role')
        .optional()
        .isIn(['patient', 'doctor', 'admin'])
        .withMessage('Invalid role')
];

// Валидация логина
exports.validateLogin = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
];

// Валидация создания appointment
exports.validateAppointment = [
    body('doctorId')
        .isMongoId()
        .withMessage('Invalid doctor ID'),
    body('date')
        .isISO8601()
        .withMessage('Invalid date format')
        .custom((value) => {
            const date = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (date < today) {
                throw new Error('Cannot book appointment in the past');
            }
            return true;
        }),
    body('time')
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Time must be in HH:MM format'),
    body('reason')
        .trim()
        .notEmpty()
        .withMessage('Appointment reason is required')
        .isLength({ max: 500 })
        .withMessage('Reason must not exceed 500 characters'),
    body('type')
        .optional()
        .isIn(['Первичный прием', 'Повторный прием', 'Консультация', 'Процедура', 'Обследование'])
        .withMessage('Invalid appointment type')
];

// Валидация обновления appointment
exports.validateAppointmentUpdate = [
    param('id')
        .isMongoId()
        .withMessage('Invalid appointment ID'),
    body('status')
        .optional()
        .isIn(['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'])
        .withMessage('Invalid status'),
    body('date')
        .optional()
        .isISO8601()
        .withMessage('Invalid date format'),
    body('time')
        .optional()
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Time must be in HH:MM format')
];

// Валидация создания доктора
exports.validateDoctor = [
    body('userId')
        .optional()
        .isMongoId()
        .withMessage('Invalid user ID'),
    body('specialty')
        .notEmpty()
        .withMessage('Specialty is required')
        .isIn([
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
        ])
        .withMessage('Invalid specialty'),
    body('experience')
        .isInt({ min: 0 })
        .withMessage('Experience must be a positive number'),
    body('price')
        .isInt({ min: 0 })
        .withMessage('Price must be a positive number'),
    body('duration')
        .optional()
        .isInt({ min: 15, max: 120 })
        .withMessage('Duration must be between 15 and 120 minutes'),
    body('workingDays')
        .optional()
        .isArray()
        .withMessage('Working days must be an array'),
    body('workingDays.*')
        .optional()
        .isIn(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])
        .withMessage('Invalid working day')
];

// Валидация обновления пациента
exports.validatePatientUpdate = [
    param('id')
        .isMongoId()
        .withMessage('Invalid patient ID'),
    body('dateOfBirth')
        .optional()
        .isISO8601()
        .withMessage('Invalid date format')
        .custom((value) => {
            const date = new Date(value);
            const today = new Date();
            if (date > today) {
                throw new Error('Date of birth cannot be in the future');
            }
            return true;
        }),
    body('gender')
        .optional()
        .isIn(['male', 'female', 'other'])
        .withMessage('Invalid gender'),
    body('bloodType')
        .optional()
        .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'])
        .withMessage('Invalid blood type')
];

// Валидация пагинации
exports.validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    query('sort')
        .optional()
        .matches(/^-?[a-zA-Z_]+$/)
        .withMessage('Invalid sort parameter')
];

// Валидация поиска
exports.validateSearch = [
    query('q')
        .optional()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Search query must be between 1 and 100 characters')
];

// Валидация ObjectId
exports.validateObjectId = (paramName = 'id') => [
    param(paramName)
        .isMongoId()
        .withMessage(`Invalid ${paramName}`)
];

// Санитизация входных данных
exports.sanitizeInput = (req, res, next) => {
    // Удаляем потенциально опасные поля
    delete req.body._id;
    delete req.body.__v;
    delete req.body.createdAt;
    delete req.body.updatedAt;

    // Рекурсивная функция для очистки объектов
    const sanitize = (obj) => {
        for (let key in obj) {
            if (obj[key] && typeof obj[key] === 'object') {
                sanitize(obj[key]);
            } else if (typeof obj[key] === 'string') {
                // Удаляем лишние пробелы
                obj[key] = obj[key].trim();

                // Защита от XSS (базовая)
                obj[key] = obj[key]
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#x27;')
                    .replace(/\//g, '&#x2F;');
            }
        }
    };

    if (req.body) {
        sanitize(req.body);
    }

    next();
};