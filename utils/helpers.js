function flash(req, type, text) {
  req.session.flash = { type, text };
}

function getErrors(err) {
  return Object.values(err.errors).map((e) => e.message);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { flash, getErrors, escapeRegex };
