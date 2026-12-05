const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { flash } = require('../utils/helpers');

exports.showLogin = (req, res) => {
  if (req.query.loggedout) {
    res.locals.flash = { type: 'success', text: 'You have been logged out.' };
  }
  res.render('auth/login', { title: 'Login' });
};

exports.login = async (req, res, next) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = username ? await User.findOne({ username }) : null;
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!valid) {
    flash(req, 'danger', 'Invalid username or password.');
    return res.redirect('/login');
  }

  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = { id: user._id.toString(), name: user.name, username: user.username, role: user.role };
    req.session.flash = { type: 'success', text: `Welcome, ${user.name}!` };
    req.session.save((saveErr) => {
      if (saveErr) return next(saveErr);
      res.redirect('/');
    });
  });
};

exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('evreg.sid');
    res.redirect('/login?loggedout=1');
  });
};
