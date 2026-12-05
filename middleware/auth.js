const { flash } = require('../utils/helpers');

function requireLogin(req, res, next) {
  if (req.session && req.session.user) return next();
  flash(req, 'warning', 'Please log in to continue.');
  return res.redirect('/login');
}

function redirectIfLoggedIn(req, res, next) {
  if (req.session && req.session.user) return res.redirect('/');
  return next();
}

module.exports = { requireLogin, redirectIfLoggedIn };
