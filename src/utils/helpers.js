// ========== src/utils/helpers.js ==========
/**
 * Вспомогательные функции для работы с датами, форматированием и т.д.
 */

// Форматирование даты в читаемый формат
exports.formatDate = (date, format = 'DD.MM.YYYY') => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    switch (format) {
        case 'DD.MM.YYYY':
            return `${day}.${month}.${year}`;
        case 'YYYY-MM-DD':
            return `${year}-${month}-${day}`;
        case 'DD/MM/YYYY':
            return `${day}/${month}/${year}`;
        default:
            return d.toLocaleDateString('ru-RU');
    }
};

// Форматирование времени
exports.formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
};

// Добавление минут к времени
exports.addMinutesToTime = (time, minutes) => {
    const [hours, mins] = time.split(':').map(Number);
    const totalMinutes = hours * 60 + mins + minutes;
    const newHours = Math.floor(totalMinutes / 60);
    const newMinutes = totalMinutes % 60;
    return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
};

// Проверка, является ли время в рабочих часах
exports.isTimeInWorkingHours = (time, workingHours) => {
    const timeMinutes = timeToMinutes(time);
    const startMinutes = timeToMinutes(workingHours.start);
    const endMinutes = timeToMinutes(workingHours.end);
    return timeMinutes >= startMinutes && timeMinutes < endMinutes;
};

// Проверка, является ли время в перерыве
exports.isTimeInBreak = (time, breakTime) => {
    if (!breakTime || !breakTime.start || !breakTime.end) return false;
    const timeMinutes = timeToMinutes(time);
    const startMinutes = timeToMinutes(breakTime.start);
    const endMinutes = timeToMinutes(breakTime.end);
    return timeMinutes >= startMinutes && timeMinutes < endMinutes;
};

// Конвертация времени в минуты
const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

// Генерация временных слотов
exports.generateTimeSlots = (startTime, endTime, duration, breakTime = null) => {
    const slots = [];
    let currentTime = startTime;

    while (currentTime < endTime) {
        // Проверяем, не попадает ли слот в перерыв
        const isBreak = breakTime && exports.isTimeInBreak(currentTime, breakTime);

        slots.push({
            time: currentTime,
            isAvailable: !isBreak,
            isBreak: isBreak
        });

        currentTime = exports.addMinutesToTime(currentTime, duration);
    }

    return slots;
};

// Расчет возраста
exports.calculateAge = (birthDate) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }

    return age;
};

// Форматирование телефона
exports.formatPhone = (phone) => {
    // Удаляем все не-цифровые символы
    const cleaned = phone.replace(/\D/g, '');

    // Форматируем в +7 (XXX) XXX-XX-XX
    if (cleaned.length === 11 && cleaned.startsWith('7')) {
        return `+7 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7, 9)}-${cleaned.slice(9, 11)}`;
    }

    return phone;
};

// Генерация случайного пароля
exports.generatePassword = (length = 12) => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
};

// Пагинация
exports.paginate = (query) => {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    return {
        page,
        limit,
        skip
    };
};

// Сортировка
exports.parseSort = (sortString) => {
    if (!sortString) return { createdAt: -1 };

    const sortFields = sortString.split(',');
    const sort = {};

    sortFields.forEach(field => {
        if (field.startsWith('-')) {
            sort[field.slice(1)] = -1;
        } else {
            sort[field] = 1;
        }
    });

    return sort;
};

// Фильтрация пустых значений из объекта
exports.removeEmptyFields = (obj) => {
    const cleaned = {};
    Object.keys(obj).forEach(key => {
        if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
            cleaned[key] = obj[key];
        }
    });
    return cleaned;
};

// Генерация уникального кода (для номера записи и т.д.)
exports.generateUniqueCode = (prefix = 'APP') => {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substr(2, 5);
    return `${prefix}-${timestamp}-${randomStr}`.toUpperCase();
};

// Проверка рабочего дня
exports.isWorkingDay = (date, workingDays) => {
    const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
    return workingDays.includes(dayOfWeek);
};

// Получение следующего доступного рабочего дня
exports.getNextWorkingDay = (startDate, workingDays) => {
    let currentDate = new Date(startDate);
    let attempts = 0;

    while (attempts < 30) { // Максимум 30 дней вперед
        if (exports.isWorkingDay(currentDate, workingDays)) {
            return currentDate;
        }
        currentDate.setDate(currentDate.getDate() + 1);
        attempts++;
    }

    return null;
};

// Расчет длительности в минутах между двумя временами
exports.getTimeDifferenceInMinutes = (startTime, endTime) => {
    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    return end - start;
};

// Валидация email
exports.isValidEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
};

// Валидация телефона (Казахстан)
exports.isValidPhone = (phone) => {
    const re = /^\+?7\d{10}$/;
    return re.test(phone.replace(/\D/g, ''));
};