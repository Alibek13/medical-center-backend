// ========== src/app.js ==========
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Import routes
const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const patientRoutes = require('./routes/patients');
const appointmentRoutes = require('./routes/appointments');
const scheduleRoutes = require('./routes/schedule');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:4200',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});

app.use('/api', limiter);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/schedule', scheduleRoutes);

// Health check endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Medical Center API',
        version: '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString()
    });
});

// API documentation endpoint
app.get('/api', (req, res) => {
    res.json({
        message: 'Medical Center API Documentation',
        version: '1.0.0',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                me: 'GET /api/auth/me',
                logout: 'POST /api/auth/logout'
            },
            doctors: {
                list: 'GET /api/doctors',
                get: 'GET /api/doctors/:id',
                create: 'POST /api/doctors',
                update: 'PUT /api/doctors/:id',
                delete: 'DELETE /api/doctors/:id'
            },
            patients: {
                list: 'GET /api/patients',
                get: 'GET /api/patients/:id',
                update: 'PUT /api/patients/:id'
            },
            appointments: {
                list: 'GET /api/appointments',
                get: 'GET /api/appointments/:id',
                create: 'POST /api/appointments',
                update: 'PUT /api/appointments/:id',
                cancel: 'DELETE /api/appointments/:id'
            },
            schedule: {
                doctor: 'GET /api/schedule/doctor/:doctorId',
                available: 'GET /api/schedule/available/:doctorId',
                create: 'POST /api/schedule'
            }
        }
    });
});

// 404 handler
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    });
});

// Error handler middleware (должен быть последним)
app.use(errorHandler);

module.exports = app;