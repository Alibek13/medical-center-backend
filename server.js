const dotenv = require('dotenv');
dotenv.config();

const app = require('./src/app');
const connectDB = require('./src/config/database');

// Подключение к MongoDB
connectDB();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`
    🏥 Medical Center Backend
    ========================
    🚀 Server running on port ${PORT}
    🌍 Environment: ${process.env.NODE_ENV}
    📦 API URL: http://localhost:${PORT}
    📊 MongoDB: ${process.env.MONGODB_URI}
    `);
});

// Обработка необработанных промисов
process.on('unhandledRejection', (err) => {
    console.log('❌ UNHANDLED REJECTION! Shutting down...');
    console.log(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});