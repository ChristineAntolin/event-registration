const router = require('express').Router();
const auth = require('../controllers/authController');
const { redirectIfLoggedIn } = require('../middleware/auth');

router.get('/login', redirectIfLoggedIn, auth.showLogin);
router.post('/login', redirectIfLoggedIn, auth.login);
router.post('/logout', auth.logout);

module.exports = router;
