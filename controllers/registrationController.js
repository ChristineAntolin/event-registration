const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { encrypt } = require('../utils/crypto');
const { flash, getErrors, escapeRegex } = require('../utils/helpers');

const STATUSES = ['Pending', 'Confirmed', 'Cancelled'];
const PHONE_RX = /^[0-9+\-\s()]{7,15}$/;

const notFound = (res) => res.status(404).render('404', { title: 'Not Found' });

const readInput = (body) => ({
  event: String(body.event || ''),
  fullName: String(body.fullName || ''),
  email: String(body.email || ''),
  phone: String(body.phone || '').trim(),
  status: STATUSES.includes(body.status) ? body.status : 'Pending',
});


async function validateInput(input, excludeId) {
  const errors = [];
  if (!mongoose.isValidObjectId(input.event)) {
    errors.push('Please select an event.');
    return errors;
  }
  if (!PHONE_RX.test(input.phone)) {
    errors.push('Phone number must be 7-15 characters (digits, +, -, spaces, parentheses).');
  }
  const event = await Event.findById(input.event);
  if (!event) {
    errors.push('Selected event does not exist.');
  } else if (input.status !== 'Cancelled') {
    const filter = { event: event._id, status: { $ne: 'Cancelled' } };
    if (excludeId) filter._id = { $ne: excludeId };
    const used = await Registration.countDocuments(filter);
    if (used >= event.capacity) errors.push(`"${event.title}" is already full (${event.capacity} slots).`);
  }
  return errors;
}

async function renderForm(res, { statusCode = 200, heading, action, registration, errors }) {
  const events = await Event.find().sort({ date: 1 });
  return res.status(statusCode).render('registrations/form', {
    title: heading, heading, action, registration, events, errors, statuses: STATUSES,
  });
}


exports.index = async (req, res) => {
  const q = String(req.query.q || '').trim();
  const status = String(req.query.status || '');
  const eventId = String(req.query.event || '');
  const sort = String(req.query.sort || 'newest');

  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }];
  }
  if (STATUSES.includes(status)) filter.status = status;
  if (mongoose.isValidObjectId(eventId)) filter.event = eventId;

  const sortMap = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, name: { fullName: 1 } };
  const registrations = await Registration.find(filter)
    .populate('event', 'title date')
    .sort(sortMap[sort] || sortMap.newest);
  const events = await Event.find().sort({ date: 1 });

  res.render('registrations/index', {
    title: 'Registrations', registrations, events, statuses: STATUSES, q, status, eventId, sort,
  });
};


exports.newForm = async (req, res) => {
  const preset = mongoose.isValidObjectId(req.query.event) ? req.query.event : '';
  return renderForm(res, {
    heading: 'New Registration', action: '/registrations', registration: { event: preset, status: 'Pending' }, errors: [],
  });
};

exports.create = async (req, res) => {
  const input = readInput(req.body);
  const errors = await validateInput(input);

  if (!errors.length) {
    try {
      await Registration.create({
        event: input.event,
        fullName: input.fullName,
        email: input.email,
        phoneEncrypted: encrypt(input.phone), 
        status: input.status,
        registeredBy: req.session.user.id,
      });
      flash(req, 'success', 'Registration saved successfully.');
      return res.redirect('/registrations');
    } catch (err) {
      if (err.name === 'ValidationError') errors.push(...getErrors(err));
      else if (err.code === 11000) errors.push('This email is already registered for the selected event.');
      else throw err;
    }
  }
  return renderForm(res, {
    statusCode: 400, heading: 'New Registration', action: '/registrations', registration: input, errors,
  });
};


exports.show = async (req, res) => {
  const registration = await Registration.findById(req.params.id).populate('event').populate('registeredBy', 'name');
  if (!registration) return notFound(res);
  res.render('registrations/show', {
    title: registration.fullName, registration, phone: registration.getPhone(),
  });
};

exports.editForm = async (req, res) => {
  const reg = await Registration.findById(req.params.id);
  if (!reg) return notFound(res);
  return renderForm(res, {
    heading: 'Edit Registration',
    action: `/registrations/${reg._id}/update`,
    registration: { event: reg.event.toString(), fullName: reg.fullName, email: reg.email, phone: reg.getPhone(), status: reg.status },
    errors: [],
  });
};

exports.update = async (req, res) => {
  const reg = await Registration.findById(req.params.id);
  if (!reg) return notFound(res);

  const input = readInput(req.body);
  const errors = await validateInput(input, reg._id);

  if (!errors.length) {
    try {
      reg.event = input.event;
      reg.fullName = input.fullName;
      reg.email = input.email;
      reg.phoneEncrypted = encrypt(input.phone); 
      reg.status = input.status;
      await reg.save();
      flash(req, 'success', 'Registration updated successfully.');
      return res.redirect(`/registrations/${reg._id}`);
    } catch (err) {
      if (err.name === 'ValidationError') errors.push(...getErrors(err));
      else if (err.code === 11000) errors.push('This email is already registered for the selected event.');
      else throw err;
    }
  }
  return renderForm(res, {
    statusCode: 400, heading: 'Edit Registration', action: `/registrations/${req.params.id}/update`, registration: input, errors,
  });
};

exports.destroy = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
  await Registration.findByIdAndDelete(req.params.id);
  flash(req, 'success', 'Registration deleted.');
  res.redirect('/registrations');
};
