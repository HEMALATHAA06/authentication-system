// controllers/authController.js
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/tokenUtils');

const cookieOptions = (maxAgeMs = 15 * 60 * 1000) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: maxAgeMs,
});

exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'Missing fields' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'User with that email already exists' });

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const user = new User({ username, email, passwordHash });
    await user.save();

    res.status(201).json({ message: 'User registered' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// exports.login = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

//     const user = await User.findOne({ email });
//     if (!user) return res.status(401).json({ message: 'Invalid credentials' });

//     const valid = await bcrypt.compare(password, user.passwordHash);
//     if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

//     const accessToken = signAccessToken(user);
//     const refreshToken = signRefreshToken(user);

//     user.refreshToken = refreshToken;
//     await user.save();

//     // create session
//     req.session.userId = user._id;

//     // set cookies
//     res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));
//     res.cookie('refreshToken', refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

//     res.json({ message: 'Logged in', user: { id: user._id, username: user.username, role: user.role } });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: 'Server error' });
//   }
// };

// exports.refreshToken = async (req, res) => {
//   try {
//     const token = req.cookies?.refreshToken || req.body?.refreshToken;
//     if (!token) return res.status(401).json({ message: 'No refresh token' });

//     let payload;
//     try {
//       payload = verifyRefreshToken(token);
//     } catch (err) {
//       return res.status(401).json({ message: 'Invalid refresh token' });
//     }

//     const userId = payload.sub;
//     const user = await User.findById(userId);
//     if (!user || !user.refreshToken) return res.status(401).json({ message: 'Invalid refresh token' });

//     if (user.refreshToken !== token) {
//       user.refreshToken = null;
//       await user.save();
//       return res.status(401).json({ message: 'Refresh token mismatch' });
//     }

//     const accessToken = signAccessToken(user);
//     const newRefreshToken = signRefreshToken(user);

//     user.refreshToken = newRefreshToken;
//     await user.save();

//     res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));
//     res.cookie('refreshToken', newRefreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

//     res.json({ message: 'Tokens refreshed' });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: 'Server error' });
//   }
// };
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    user.refreshToken = refreshToken;
    await user.save();

    // create session
    req.session.userId = user._id;

    // set cookies
    res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

    res.json({
      message: 'Logged in',
      user: { id: user._id, username: user.username, role: user.role },
      tokens: {
        accessToken,
        refreshToken
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) return res.status(401).json({ message: 'No refresh token' });

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const userId = payload.sub;
    const user = await User.findById(userId);
    if (!user || !user.refreshToken) return res.status(401).json({ message: 'Invalid refresh token' });

    if (user.refreshToken !== token) {
      user.refreshToken = null;
      await user.save();
      return res.status(401).json({ message: 'Refresh token mismatch' });
    }

    const accessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);

    user.refreshToken = newRefreshToken;
    await user.save();

    res.cookie('accessToken', accessToken, cookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', newRefreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

    res.json({
      message: 'Tokens refreshed',
      tokens: {
        accessToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.logout = async (req, res) => {
  try {
    if (req.session && req.session.userId) {
      const user = await User.findById(req.session.userId);
      if (user) {
        user.refreshToken = null;
        await user.save();
      }
    } else {
      const token = req.cookies?.refreshToken;
      if (token) {
        try {
          const payload = verifyRefreshToken(token);
          const user = await User.findById(payload.sub);
          if (user) {
            user.refreshToken = null;
            await user.save();
          }
        } catch (err) { /* ignore invalid token */ }
      }
    }

    req.session.destroy((err) => {
      res.clearCookie('connect.sid');
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      if (err) {
        console.error('Session destroy error:', err);
      }
      res.json({ message: 'Logged out' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
