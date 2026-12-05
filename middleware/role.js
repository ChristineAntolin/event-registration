function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const user = req.session && req.session.user;
    if (user && allowedRoles.includes(user.role)) return next();
    return res.status(403).render('unauthorized', { title: 'Access Denied' });
  };
}

module.exports = { requireRole };
