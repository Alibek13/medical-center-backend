// ========== src/utils/emailService.js ==========
const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        // Создаем транспортер для отправки email
        if (process.env.EMAIL_HOST && process.env.EMAIL_USER) {
            this.transporter = nodemailer.createTransporter({
                host: process.env.EMAIL_HOST,
                port: process.env.EMAIL_PORT || 587,
                secure: false, // true for 465, false for other ports
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS
                }
            });

            // Проверяем соединение
            this.transporter.verify((error, success) => {
                if (error) {
                    console.log('❌ Email service error:', error);
                } else {
                    console.log('✅ Email service ready');
                }
            });
        } else {
            console.log('⚠️ Email service not configured (EMAIL_HOST and EMAIL_USER not set)');
            this.transporter = null;
        }
    }

    // Базовый метод отправки email
    async sendEmail(options) {
        if (!this.transporter) {
            console.log('Email service not configured, skipping email:', options.subject);
            return false;
        }

        try {
            const mailOptions = {
                from: `Medical Center <${process.env.EMAIL_USER}>`,
                to: options.to,
                subject: options.subject,
                html: options.html,
                text: options.text
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log('Email sent:', info.messageId);
            return true;
        } catch (error) {
            console.error('Error sending email:', error);
            return false;
        }
    }

    // Отправка приветственного письма
    async sendWelcomeEmail(user) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0;">Добро пожаловать в Medical Center!</h1>
                </div>
                <div style="padding: 30px; background: #f7f7f7;">
                    <h2>Здравствуйте, ${user.firstName} ${user.lastName}!</h2>
                    <p>Ваша регистрация успешно завершена.</p>
                    <p>Теперь вы можете:</p>
                    <ul>
                        <li>Записаться на прием к врачу</li>
                        <li>Просматривать историю посещений</li>
                        <li>Получать напоминания о приемах</li>
                        <li>Хранить медицинские документы</li>
                    </ul>
                    <p>Ваши данные для входа:</p>
                    <p><strong>Email:</strong> ${user.email}</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${process.env.CLIENT_URL}/login" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Войти в личный кабинет</a>
                    </div>
                    <p style="color: #666; font-size: 12px;">Если вы не регистрировались на нашем сайте, проигнорируйте это письмо.</p>
                </div>
                <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
                    <p>&copy; 2024 Medical Center. Все права защищены.</p>
                </div>
            </div>
        `;

        return this.sendEmail({
            to: user.email,
            subject: 'Добро пожаловать в Medical Center',
            html,
            text: `Здравствуйте, ${user.firstName} ${user.lastName}! Ваша регистрация успешно завершена.`
        });
    }

    // Отправка уведомления о записи
    async sendAppointmentConfirmation(appointment, patient, doctor) {
        const date = new Date(appointment.date).toLocaleDateString('ru-RU');

        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0;">Подтверждение записи</h1>
                </div>
                <div style="padding: 30px; background: #f7f7f7;">
                    <h2>Уважаемый(ая) ${patient.user.firstName} ${patient.user.lastName}!</h2>
                    <p>Ваша запись успешно подтверждена.</p>
                    <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                        <h3 style="color: #667eea; margin-top: 0;">Детали приема:</h3>
                        <p><strong>Врач:</strong> ${doctor.user.lastName} ${doctor.user.firstName} ${doctor.user.middleName || ''}</p>
                        <p><strong>Специальность:</strong> ${doctor.specialty}</p>
                        <p><strong>Дата:</strong> ${date}</p>
                        <p><strong>Время:</strong> ${appointment.time}</p>
                        <p><strong>Тип приема:</strong> ${appointment.type}</p>
                        <p><strong>Стоимость:</strong> ${appointment.price} ₸</p>
                    </div>
                    <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0;">
                        <p style="margin: 0;"><strong>⚠️ Важно:</strong></p>
                        <ul style="margin: 10px 0;">
                            <li>Приходите за 10 минут до назначенного времени</li>
                            <li>Возьмите с собой документы и результаты предыдущих обследований</li>
                            <li>В случае опоздания более чем на 15 минут, прием может быть отменен</li>
                        </ul>
                    </div>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${process.env.CLIENT_URL}/appointments/${appointment._id}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Подробнее о записи</a>
                    </div>
                    <p style="color: #666; font-size: 12px;">Если вам необходимо отменить или перенести прием, пожалуйста, сделайте это не позднее чем за 24 часа.</p>
                </div>
                <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
                    <p>Medical Center | Телефон: +7 (727) 123-45-67</p>
                    <p>&copy; 2024 Medical Center. Все права защищены.</p>
                </div>
            </div>
        `;

        return this.sendEmail({
            to: patient.user.email,
            subject: `Подтверждение записи на ${date} в ${appointment.time}`,
            html,
            text: `Ваша запись к врачу ${doctor.user.lastName} ${doctor.user.firstName} на ${date} в ${appointment.time} подтверждена.`
        });
    }

    // Напоминание о приеме
    async sendAppointmentReminder(appointment, patient, doctor) {
        const date = new Date(appointment.date).toLocaleDateString('ru-RU');

        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0;">⏰ Напоминание о приеме</h1>
                </div>
                <div style="padding: 30px; background: #f7f7f7;">
                    <h2>Уважаемый(ая) ${patient.user.firstName} ${patient.user.lastName}!</h2>
                    <p>Напоминаем вам о завтрашнем приеме у врача.</p>
                    <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                        <p><strong>Врач:</strong> ${doctor.user.lastName} ${doctor.user.firstName}</p>
                        <p><strong>Специальность:</strong> ${doctor.specialty}</p>
                        <p><strong>Дата:</strong> ${date}</p>
                        <p><strong>Время:</strong> ${appointment.time}</p>
                        <p><strong>Адрес:</strong> г. Алматы, ул. Абая, 150</p>
                    </div>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${process.env.CLIENT_URL}/appointments/${appointment._id}" style="background: #f5576c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Подробная информация</a>
                    </div>
                </div>
            </div>
        `;

        return this.sendEmail({
            to: patient.user.email,
            subject: `Напоминание: прием у врача завтра в ${appointment.time}`,
            html,
            text: `Напоминаем о приеме у врача ${doctor.user.lastName} ${doctor.user.firstName} завтра (${date}) в ${appointment.time}.`
        });
    }

    // Уведомление об отмене
    async sendAppointmentCancellation(appointment, patient, doctor, reason) {
        const date = new Date(appointment.date).toLocaleDateString('ru-RU');

        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0;">❌ Запись отменена</h1>
                </div>
                <div style="padding: 30px; background: #f7f7f7;">
                    <h2>Уважаемый(ая) ${patient.user.firstName} ${patient.user.lastName}!</h2>
                    <p>К сожалению, ваша запись была отменена.</p>
                    <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                        <p><strong>Врач:</strong> ${doctor.user.lastName} ${doctor.user.firstName}</p>
                        <p><strong>Дата:</strong> ${date}</p>
                        <p><strong>Время:</strong> ${appointment.time}</p>
                        ${reason ? `<p><strong>Причина:</strong> ${reason}</p>` : ''}
                    </div>
                    <p>Вы можете записаться на другое удобное время через личный кабинет.</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${process.env.CLIENT_URL}/booking" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Записаться повторно</a>
                    </div>
                </div>
            </div>
        `;

        return this.sendEmail({
            to: patient.user.email,
            subject: `Отмена записи на ${date}`,
            html,
            text: `Ваша запись к врачу ${doctor.user.lastName} ${doctor.user.firstName} на ${date} в ${appointment.time} была отменена.`
        });
    }

    // Отправка результатов
    async sendTestResults(patient, testName, resultsUrl) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0;">📋 Результаты анализов готовы</h1>
                </div>
                <div style="padding: 30px; background: #f7f7f7;">
                    <h2>Уважаемый(ая) ${patient.user.firstName} ${patient.user.lastName}!</h2>
                    <p>Результаты вашего обследования "${testName}" готовы.</p>
                    <p>Вы можете просмотреть их в личном кабинете.</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${resultsUrl}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Просмотреть результаты</a>
                    </div>
                    <p style="color: #666; font-size: 12px;">Для интерпретации результатов рекомендуем обратиться к вашему лечащему врачу.</p>
                </div>
            </div>
        `;

        return this.sendEmail({
            to: patient.user.email,
            subject: `Результаты анализов: ${testName}`,
            html,
            text: `Результаты вашего обследования "${testName}" готовы. Вы можете просмотреть их в личном кабинете.`
        });
    }
}

module.exports = new EmailService();