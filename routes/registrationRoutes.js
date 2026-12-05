const router = require('express').Router();
const regs = require('../controllers/registrationController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(requireLogin);

router.get('/', regs.index);
router.get('/new', regs.newForm);
router.post('/', regs.create);
router.get('/:id', regs.show);
router.get('/:id/edit', regs.editForm);
router.post('/:id/update', regs.update);
router.post('/:id/delete', requireRole('admin'), regs.destroy); 

module.exports = router;
