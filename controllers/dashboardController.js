const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');

exports.index = async (req, res) => {
  const now = new Date();
  const [totalEvents, upcomingEvents, totalRegs, pending, confirmed, cancelled, totalUsers] = await Promise.all([
    Event.countDocuments(),
    Event.countDocuments({ date: { $gte: now } }),
    Registration.countDocuments(),
    Registration.countDocuments({ status: 'Pending' }),
    Registration.countDocuments({ status: 'Confirmed' }),
    Registration.countDocuments({ status: 'Cancelled' }),
    User.countDocuments(),
  ]);

  const recent = await Registration.find().populate('event', 'title').sort({ createdAt: -1 }).limit(5);
  const upcoming = await Event.find({ date: { $gte: now } }).sort({ date: 1 }).limit(5);

  res.render('dashboard', {
    title: 'Dashboard',
    stats: { totalEvents, upcomingEvents, totalRegs, pending, confirmed, cancelled, totalUsers },
    recent,
    upcoming,
  });
};
