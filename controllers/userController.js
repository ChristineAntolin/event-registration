const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const { flash, getErrors } = require('../utils/helpers');

const SALT_ROUNDS = 12;
const ROLES = ['admin', 'staff'];

const renderIndex = async (res, { statusCode = 200, errors = [], values = {} } = {}) => {
  const users = await User.find().sort({ createdAt: 1 });
  return res.status(statusCode).render('users/index', { title: 'Users', users, errors, values, roles: ROLES });
};

exports.index = (req, res) => renderIndex(res);

exports.create = async (req, res) => {
  const values = {
    name: String(req.body.name || ''),
    username: String(req.body.username || ''),
    role: ROLES.includes(req.body.role) ? req.body.role : 'staff',
  };
  const password = String(req.body.password || '');
  const errors = [];
  if (password.length < 8) errors.push('Password must be at least 8 characters.');

  if (!errors.length) {
    try {
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS); // salted + hashed
      await User.create({ ...values, passwordHash });
      flash(req, 'success', `User "${values.username}" created.`);
      return res.redirect('/users');
    } catch (err) {
      if (err.name === 'ValidationError') errors.push(...getErrors(err));
      else if (err.code === 11000) errors.push('That username is already taken.');
      else throw err;
    }
  }
  return renderIndex(res, { statusCode: 400, errors, values });
};

exports.updateRole = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.redirect('/users');
  if (req.params.id === req.session.user.id) {
    flash(req, 'warning', 'You cannot change your own role.');
    return res.redirect('/users');
  }
  const role = ROLES.includes(req.body.role) ? req.body.role : null;
  if (!role) {
    flash(req, 'danger', 'Invalid role.');
    return res.redirect('/users');
  }
  await User.findByIdAndUpdate(req.params.id, { role });
  flash(req, 'success', 'User role updated.');
  res.redirect('/users');
};

exports.destroy = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.redirect('/users');
  if (req.params.id === req.session.user.id) {
    flash(req, 'warning', 'You cannot delete your own account.');
    return res.redirect('/users');
  }
  await User.findByIdAndDelete(req.params.id);
  flash(req, 'success', 'User deleted.');
  res.redirect('/users');
};
