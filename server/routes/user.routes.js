const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/', authorize('admin'), getUsers);
router.get('/:id', getUserById);
router.post('/', authorize('admin'), createUser);
router.patch('/:id', updateUser);
router.delete('/:id', authorize('admin'), deleteUser);

module.exports = router;
