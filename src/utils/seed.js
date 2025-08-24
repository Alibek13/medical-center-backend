// ========== src/utils/seed.js ==========
const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const User = require('../models/user');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

const seedData = async () => {
    try {
        // Подключаемся к MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/medical_center');
        console.log('Connected to MongoDB');

        // Очищаем существующие данные
        await User.deleteMany({});
        await Doctor.deleteMany({});
        await Patient.deleteMany({});
        console.log('Cleared existing data');

        // Создаем админа
        const admin = await User.create({
            email: 'admin@medical.kz',
            password: 'Admin123!',
            firstName: 'Админ',
            lastName: 'Администратор',
            middleName: 'Админович',
            phone: '+77001234567',
            role: 'admin'
        });
        console.log('Admin created');

        // Создаем докторов
        const doctorUser1 = await User.create({
            email: 'doctor@medical.kz',
            password: 'Doctor123!',
            firstName: 'Гулжан',
            lastName: 'Абдурахманова',
            middleName: 'Жаксыгельдиевна',
            phone: '+77011234567',
            role: 'doctor'
        });

        const doctor1 = await Doctor.create({
            user: doctorUser1._id,
            specialty: 'Терапевт',
            experience: 15,
            price: 12000,
            duration: 30,
            rating: 4.9,
            reviewsCount: 127,
            about: 'Врач высшей категории с 15-летним опытом работы. Специализируюсь на диагностике и лечении заболеваний внутренних органов.',
            education: [
                {
                    institution: 'КазНМУ им. С.Д. Асфендиярова',
                    degree: 'Врач-терапевт',
                    year: 2008
                }
            ],
            languages: ['Казахский', 'Русский', 'Английский'],
            workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
            workingHours: { start: '09:00', end: '18:00' },
            breakTime: { start: '13:00', end: '14:00' }
        });

        const doctorUser2 = await User.create({
            email: 'cardiologist@medical.kz',
            password: 'Doctor123!',
            firstName: 'Нурлан',
            lastName: 'Сагындыков',
            middleName: 'Маратович',
            phone: '+77021234567',
            role: 'doctor'
        });

        const doctor2 = await Doctor.create({
            user: doctorUser2._id,
            specialty: 'Кардиолог',
            experience: 20,
            price: 15000,
            duration: 45,
            rating: 4.8,
            reviewsCount: 89,
            about: 'Врач-кардиолог высшей категории. Занимаюсь диагностикой и лечением сердечно-сосудистых заболеваний.',
            education: [
                {
                    institution: 'КазНМУ им. С.Д. Асфендиярова',
                    degree: 'Врач-кардиолог',
                    year: 2003
                }
            ],
            languages: ['Казахский', 'Русский'],
            workingDays: ['monday', 'tuesday', 'thursday', 'friday', 'saturday'],
            workingHours: { start: '10:00', end: '19:00' },
            breakTime: { start: '14:00', end: '15:00' }
        });

        console.log('Doctors created');

        // Создаем пациентов
        const patientUser1 = await User.create({
            email: 'patient@medical.kz',
            password: 'Patient123!',
            firstName: 'Иван',
            lastName: 'Петров',
            middleName: 'Сергеевич',
            phone: '+77031234567',
            role: 'patient'
        });

        const patient1 = await Patient.create({
            user: patientUser1._id,
            dateOfBirth: new Date(1990, 5, 15),
            gender: 'male',
            bloodType: 'A+',
            address: {
                street: 'ул. Абая, 150',
                city: 'Алматы',
                region: 'Алматинская область',
                postalCode: '050000'
            },
            emergencyContact: {
                name: 'Мария Петрова',
                relationship: 'Жена',
                phone: '+77041234567'
            }
        });

        const patientUser2 = await User.create({
            email: 'patient2@medical.kz',
            password: 'Patient123!',
            firstName: 'Айгерим',
            lastName: 'Нурланова',
            middleName: 'Маратовна',
            phone: '+77051234567',
            role: 'patient'
        });

        const patient2 = await Patient.create({
            user: patientUser2._id,
            dateOfBirth: new Date(1985, 2, 20),
            gender: 'female',
            bloodType: 'B+',
            address: {
                street: 'пр. Достык, 89',
                city: 'Алматы',
                region: 'Алматинская область',
                postalCode: '050000'
            },
            allergies: ['Пенициллин', 'Пыльца'],
            chronicDiseases: ['Гипертония']
        });

        console.log('Patients created');

        console.log('\n=================================');
        console.log('✅ Seed completed successfully!');
        console.log('=================================');
        console.log('\nТестовые аккаунты:');
        console.log('------------------------');
        console.log('Админ:');
        console.log('Email: admin@medical.kz');
        console.log('Password: Admin123!');
        console.log('------------------------');
        console.log('Доктор:');
        console.log('Email: doctor@medical.kz');
        console.log('Password: Doctor123!');
        console.log('------------------------');
        console.log('Пациент:');
        console.log('Email: patient@medical.kz');
        console.log('Password: Patient123!');
        console.log('=================================\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error);
        process.exit(1);
    }
};

seedData();