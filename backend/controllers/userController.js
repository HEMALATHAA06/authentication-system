// controllers/userController.js
const User = require('../models/User');

exports.getProfile = async (req, res) => {
  try {
    const userId = req.user?.id || (req.session && req.session.userId);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const user = await User.findById(userId).select('-passwordHash -refreshToken');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user?.id || (req.session && req.session.userId);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { username, email } = req.body;
    const update = {};
    if (username) update.username = username;
    if (email) update.email = email;

    const user = await User.findByIdAndUpdate(userId, update, { new: true, runValidators: true }).select('-passwordHash -refreshToken');
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
