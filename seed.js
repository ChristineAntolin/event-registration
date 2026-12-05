require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const Event = require('./models/Event');
const Registration = require('./models/Registration');
const { encrypt } = require('./utils/crypto');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany(), Event.deleteMany(), Registration.deleteMany()]);

  await User.create([
    { name: 'Admin User', username: 'admin', role: 'admin', passwordHash: await bcrypt.hash('Admin@123', 12) },
    { name: 'Staff User', username: 'staff', role: 'staff', passwordHash: await bcrypt.hash('Staff@123', 12) },
  ]);

  const day = 24 * 60 * 60 * 1000;
  const at = (days, hour) => {
    const d = new Date(Date.now() + days * day);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const [tech, seminar, fun] = await Event.create([
    { title: 'Tech Talk 2026', description: 'Intro to web development with Node.js.', venue: 'Room 101, IT Building', date: at(10, 9), capacity: 5 },
    { title: 'Leadership Seminar', description: 'Skills for student leaders.', venue: 'Main Auditorium', date: at(20, 13), capacity: 100 },
    { title: 'Intramurals Opening', description: 'Parade and opening program.', venue: 'University Oval', date: at(-15, 8), capacity: 300 },
  ]);

  const people = [
    [tech, 'Juan Dela Cruz', 'juan.delacruz@example.com', '0917 123 4567', 'Confirmed'],
    [tech, 'Maria Santos', 'maria.santos@example.com', '0918 234 5678', 'Pending'],
    [tech, 'Pedro Reyes', 'pedro.reyes@example.com', '0919 345 6789', 'Confirmed'],
    [seminar, 'Ana Garcia', 'ana.garcia@example.com', '0920 456 7890', 'Pending'],
    [seminar, 'Jose Rizal Jr.', 'jose.rizal@example.com', '0921 567 8901', 'Cancelled'],
    [fun, 'Liza Mendoza', 'liza.mendoza@example.com', '0922 678 9012', 'Confirmed'],
  ];

  await Registration.create(
    people.map(([event, fullName, email, phone, status]) => ({
      event: event._id, fullName, email, status, phoneEncrypted: encrypt(phone),
    }))
  );

  console.log('Seed complete.\n  admin / Admin@123  (role: admin)\n  staff / Staff@123  (role: staff)');
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
