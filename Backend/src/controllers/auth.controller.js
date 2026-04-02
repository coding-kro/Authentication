import { userModel } from '../models/user.model.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { sessionModel } from '../models/session.model.js';
import { sendEmail } from '../services/email.service.js';
import { generateOtp, getOtpHtml } from '../utils/utils.js';
import { otpModel } from '../models/otp.model.js';

export async function registerController(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: 'Username, email and password is required',
      });
    }

    const isAlreadyRegister = await userModel.findOne({
      $or: [{ username }, { email }],
    });

    if (isAlreadyRegister) {
      return res.status(409).json({
        message: 'username and email already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
      username,
      email,
      password: hashedPassword,
    });

    const otp = generateOtp();
    const html = getOtpHtml(otp);

    const otpHash = await bcrypt.hash(otp, 10);

    await otpModel.create({
      email,
      user: user._id,
      otpHash,
    });

    await sendEmail(email, 'OTP Verification', `Your OTP code is ${otp}`, html);

    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        username: user.username,
        email: user.email,
        verified: user.verified,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

export async function loginController(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email and Password is required',
    });
  }

  const user = await userModel.findOne({ email });

  if (!user) {
    return res.status(401).json({
      message: 'Invalid email and password',
    });
  }

  if (!user.verified) {
    return res.status(401).json({
      message: 'Email not verified',
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    return res.status(401).json({
      message: 'Invalid email and password',
    });
  }

  const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

  const session = await sessionModel.create({
    user: user._id,
    refreshTokenHash,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });

  const accessToken = jwt.sign(
    {
      id: user._id,
      sessionId: session._id,
    },
    process.env.JWT_SECRET,
    { expiresIn: '15m' },
  );

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.status(200).json({
    message: 'Logged in successfully',
    user: {
      username: user.username,
      email: user.email,
    },
    accessToken,
  });
}

export async function getMeController(req, res) {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        message: 'token not found',
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    const user = await userModel.findById(decoded.id);

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    return res.status(200).json({
      message: 'User fetch successfully',
      user: {
        username: user.username,
        email: user.email,
      },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: 'Server error', error: err.message });
  }
}

export async function refreshTokenController(req, res) {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        message: 'Refresh token not found',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        message: 'Invalid or expired token',
      });
    }

    const user = await userModel.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        message: 'User not found',
      });
    }

    // Get all active sessions for this user
    const sessions = await sessionModel.find({
      user: user._id,
      revoked: false,
    });

    if (!sessions.length) {
      return res.status(401).json({
        message: 'No active session found',
      });
    }

    // Find matching session using bcrypt.compare
    let matchedSession = null;

    for (const session of sessions) {
      const isMatch = await bcrypt.compare(
        refreshToken,
        session.refreshTokenHash,
      );

      if (isMatch) {
        matchedSession = session;
        break;
      }
    }

    if (!matchedSession) {
      return res.status(401).json({
        message: 'Invalid refresh token',
      });
    }

    // Generate new tokens
    const accessToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '15m',
    });

    const newRefreshToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    // Rotate refresh token
    const newRefreshTokenHash = await bcrypt.hash(newRefreshToken, 10);

    matchedSession.refreshTokenHash = newRefreshTokenHash;
    await matchedSession.save();

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: 'Access token refreshed successfully',
      accessToken,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

export async function logoutController(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({
      message: 'Refresh token not found',
    });
  }

  // Get all active sessions
  const sessions = await sessionModel.find({ revoked: false });

  let validSession = null;

  for (const session of sessions) {
    const isMatch = await bcrypt.compare(
      refreshToken,
      session.refreshTokenHash,
    );

    if (isMatch) {
      validSession = session;
      break;
    }
  }

  if (!validSession) {
    return res.status(400).json({
      message: 'Invalid refresh token',
    });
  }

  validSession.revoked = true;
  await validSession.save();

  res.clearCookie('refreshToken');

  res.status(200).json({
    message: 'Logged out successfully',
  });
}

export async function logoutAllController(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({
      message: 'Refresh token not found',
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({
      message: 'Invalid or expired token',
    });
  }

  // verify session exists
  const sessions = await sessionModel.find({
    user: decoded.id,
    revoked: false,
  });

  let isValidToken = false;

  for (const session of sessions) {
    const isMatch = await bcrypt.compare(
      refreshToken,
      session.refreshTokenHash,
    );

    if (isMatch) {
      isValidToken = true;
      break;
    }
  }

  if (!isValidToken) {
    return res.status(401).json({
      message: 'Invalid session',
    });
  }

  // Revoke all sessions
  await sessionModel.updateMany(
    { user: decoded.id, revoked: false },
    { $set: { revoked: true } },
  );

  res.clearCookie('refreshToken');

  return res.status(200).json({
    message: 'Logged out from all devices successfully',
  });
}

export async function verifyEmailController(req, res) {
  const { otp, email } = req.body;

  const otpDoc = await otpModel.findOne({ email });

  if (!otpDoc) {
    return res.status(400).json({
      message: 'Invalid OTP',
    });
  }

  const isMatch = await bcrypt.compare(otp, otpDoc.otpHash);

  if (!isMatch) {
    return res.status(400).json({
      message: 'Invalid OTP',
    });
  }

  const user = await userModel.findByIdAndUpdate(
    otpDoc.user,
    { verified: true },
    { new: true },
  );

  await otpModel.deleteMany({
    user: otpDoc.user,
  });

  return res.status(200).json({
    message: 'Email verified successfully',
    user: {
      username: user.username,
      email: user.email,
      verified: user.verified,
    },
  });
}
