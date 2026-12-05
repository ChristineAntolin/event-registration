const router = require('express').Router();
const users = require('../controllers/userController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(requireLogin, requireRole('admin')); 

router.get('/', users.index);
router.post('/', users.create);
router.post('/:id/role', users.updateRole);
router.post('/:id/delete', users.destroy);

module.exports = router;
