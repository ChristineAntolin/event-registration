const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { flash, getErrors, escapeRegex } = require('../utils/helpers');

const pickFields = (body) => ({
  title: body.title,
  description: body.description,
  venue: body.venue,
  date: body.date,
  capacity: body.capacity,
});

const notFound = (res) => res.status(404).render('404', { title: 'Not Found' });


exports.index = async (req, res) => {
  const q = String(req.query.q || '').trim();
  const when = String(req.query.when || 'all');
  const sort = String(req.query.sort || 'date_asc');

  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { venue: rx }];
  }
  const now = new Date();
  if (when === 'upcoming') filter.date = { $gte: now };
  if (when === 'past') filter.date = { $lt: now };

  const sortMap = { date_asc: { date: 1 }, date_desc: { date: -1 }, title: { title: 1 } };
  const events = await Event.find(filter).sort(sortMap[sort] || sortMap.date_asc);

  const counts = await Registration.aggregate([
    { $match: { status: { $ne: 'Cancelled' } } },
    { $group: { _id: '$event', total: { $sum: 1 } } },
  ]);
  const registered = {};
  counts.forEach((c) => (registered[c._id.toString()] = c.total));

  res.render('events/index', { title: 'Events', events, registered, q, when, sort });
};


exports.newForm = (req, res) => {
  res.render('events/form', { title: 'New Event', heading: 'New Event', action: '/events', event: {}, errors: [] });
};

exports.create = async (req, res) => {
  try {
    await Event.create(pickFields(req.body));
    flash(req, 'success', 'Event created successfully.');
    return res.redirect('/events');
  } catch (err) {
    if (err.name !== 'ValidationError') throw err;
    return res.status(400).render('events/form', {
      title: 'New Event', heading: 'New Event', action: '/events', event: req.body, errors: getErrors(err),
    });
  }
};


exports.show = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return notFound(res);
  const registrations = await Registration.find({ event: event._id }).sort({ createdAt: -1 });
  const active = registrations.filter((r) => r.status !== 'Cancelled').length;
  res.render('events/show', { title: event.title, event, registrations, active });
};


exports.editForm = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return notFound(res);
  res.render('events/form', {
    title: 'Edit Event', heading: 'Edit Event', action: `/events/${event._id}/update`, event, errors: [],
  });
};

exports.update = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return notFound(res);

  const errors = [];
  const newCapacity = Number(req.body.capacity);
  const active = await Registration.countDocuments({ event: event._id, status: { $ne: 'Cancelled' } });
  if (!Number.isNaN(newCapacity) && newCapacity < active) {
    errors.push(`Capacity cannot be lower than the current number of registrations (${active}).`);
  }

  if (!errors.length) {
    try {
      event.set(pickFields(req.body));
      await event.save(); 
      flash(req, 'success', 'Event updated successfully.');
      return res.redirect(`/events/${event._id}`);
    } catch (err) {
      if (err.name !== 'ValidationError') throw err;
      errors.push(...getErrors(err));
    }
  }
  return res.status(400).render('events/form', {
    title: 'Edit Event', heading: 'Edit Event', action: `/events/${req.params.id}/update`,
    event: { ...req.body, _id: req.params.id }, errors,
  });
};


exports.destroy = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  await Registration.deleteMany({ event: req.params.id });
  await Event.findByIdAndDelete(req.params.id);
  flash(req, 'success', 'Event and its registrations were deleted.');
  res.redirect('/events');
};
