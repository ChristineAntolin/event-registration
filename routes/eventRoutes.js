const router = require('express').Router();
const events = require('../controllers/eventController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(requireLogin); 

router.get('/', events.index);
router.get('/new', events.newForm);
router.post('/', events.create);
router.get('/:id', events.show);
router.get('/:id/edit', events.editForm);
router.post('/:id/update', events.update);
router.post('/:id/delete', requireRole('admin'), events.destroy); 

module.exports = router;
