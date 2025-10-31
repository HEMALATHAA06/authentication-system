// controllers/adminController.js
const User = require('../models/User');

exports.listUsers = async (req, res) => {
  try {
    const users = await User.find().select('-passwordHash -refreshToken');
    res.json({ users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.assignRole = async (req, res) => {
  try {
    const { userId, role } = req.body;
    if (!userId || !role) return res.status(400).json({ message: 'Missing userId or role' });
    if (!['user', 'moderator', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = role;
    await user.save();

    res.json({ message: 'Role updated', user: { id: user._id, username: user.username, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
