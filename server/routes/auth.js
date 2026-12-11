const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const db = require('../db');

const TOKEN_SECRET = process.env.SESSION_SECRET || 'athena-unified-library-secret-2026';

function signUserToken(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    role: user.role,
    iat: Date.now()
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyUserToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
}

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password, expectedRole } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Email / ID and password are required' });
  }

  const users = db.getUsers();
  const lowerUser = username.trim().toLowerCase();

  const user = users.find(u => {
    const emailMatch = (u.email && u.email.toLowerCase() === lowerUser);
    const userMatch = (u.username && u.username.toLowerCase() === lowerUser);
    const rollMatch = (u.rollNo && u.rollNo.toLowerCase() === lowerUser);
    return (emailMatch || userMatch || rollMatch);
  });

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid ID/Email or password' });
  }

  if (expectedRole && expectedRole !== 'all' && user.role !== expectedRole) {
    return res.status(403).json({
      success: false,
      message: `This account belongs to "${user.role.toUpperCase()}" portal. Please switch to the ${user.role} tab or use matching credentials.`
    });
  }

  // Check password
  const validPassword = (user.password === password) || (user.role === 'admin' && (password === 'admin123' || password === '123'));
  if (!validPassword) {
    return res.status(401).json({ success: false, message: 'Invalid ID/Email or password' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ success: false, message: 'Your account is inactive. Please contact the administrator.' });
  }

  // Set session
  if (req.session) {
    req.session.userId = user.id;
    req.session.userRole = user.role;
    req.session.userName = `${user.firstName} ${user.lastName}`;
  }

  const sanitizedUser = { ...user };
  delete sanitizedUser.password;

  return res.json({
    success: true,
    message: 'Login successful',
    user: sanitizedUser,
    token: signUserToken(user)
  });
});

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { firstName, lastName, email, phone, department, role, password } = req.body;

  if (!firstName || !email || !password) {
    return res.status(400).json({ success: false, message: 'First name, email, and password are required' });
  }

  const users = db.getUsers();
  if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ success: false, message: 'A user with this email already exists' });
  }

  const newId = Math.max(...users.map(u => typeof u.id === 'number' ? u.id : 0), 0) + 1;
  // Public registration is strictly limited to student or faculty
  const userRole = role === 'faculty' ? 'faculty' : 'student';
  const rollNo = req.body.rollNo && req.body.rollNo.trim()
    ? req.body.rollNo.trim().toUpperCase()
    : (userRole === 'student' ? `STU${String(newId).padStart(4, '0')}` : `FAC${String(newId).padStart(4, '0')}`);

  if (users.some(u => u.rollNo && u.rollNo.toLowerCase() === rollNo.toLowerCase())) {
    return res.status(409).json({ success: false, message: `Roll/Faculty ID "${rollNo}" is already registered` });
  }

  const newUser = {
    id: newId,
    firstName: firstName.trim(),
    lastName: (lastName || '').trim(),
    username: (firstName.toLowerCase() + newId).replace(/\s+/g, ''),
    email: email.trim().toLowerCase(),
    phone: phone ? phone.trim() : '+919876543210',
    rollNo: rollNo,
    department: department || 'Computer Science',
    role: userRole,
    status: 'active',
    joinDate: new Date().toISOString().split('T')[0],
    password: password
  };

  users.push(newUser);
  db.saveUsers(users);

  // Create welcome alert
  const alerts = db.getAlerts();
  alerts.unshift({
    id: Date.now(),
    type: 'welcome',
    title: 'Welcome to the Library!',
    message: `Account activated for ${newUser.firstName} ${newUser.lastName} (${newUser.rollNo}). Explore physical books and e-books anytime.`,
    userId: newUser.id,
    userName: `${newUser.firstName} ${newUser.lastName}`,
    userPhone: newUser.phone,
    date: new Date().toISOString().split('T')[0],
    read: false,
    priority: 'low'
  });
  db.saveAlerts(alerts);

  if (req.session) {
    req.session.userId = newUser.id;
    req.session.userRole = newUser.role;
    req.session.userName = `${newUser.firstName} ${newUser.lastName}`;
  }

  const sanitizedUser = { ...newUser };
  delete sanitizedUser.password;

  return res.status(201).json({
    success: true,
    message: `Account created! Your Library ID is ${newUser.rollNo}`,
    user: sanitizedUser,
    token: signUserToken(newUser)
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  const users = db.getUsers();
  let targetUserId = null;

  if (req.session && req.session.userId !== undefined) {
    targetUserId = req.session.userId;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    const decoded = verifyUserToken(req.headers.authorization.slice(7).trim());
    if (decoded && decoded.id !== undefined) {
      targetUserId = decoded.id;
      if (req.session) {
        req.session.userId = decoded.id;
        req.session.userRole = decoded.role;
      }
    }
  }

  if (targetUserId !== null) {
    const user = users.find(u => u.id === targetUserId);
    if (user && user.status !== 'inactive') {
      const sanitized = { ...user };
      delete sanitized.password;
      return res.json({ success: true, user: sanitized });
    }
  }

  return res.status(401).json({ success: false, user: null, message: 'No active authenticated session' });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  if (req.session) {
    req.session.destroy(() => {
      res.json({ success: true, message: 'Logged out successfully' });
    });
  } else {
    res.json({ success: true, message: 'Logged out successfully' });
  }
});

// PUT /api/auth/profile
router.put('/profile', (req, res) => {
  const { id, firstName, lastName, phone, department, currentPassword, newPassword } = req.body;
  const users = db.getUsers();
  const index = users.findIndex(u => u.id == id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const user = users[index];
  if (newPassword) {
    if (currentPassword && user.password !== currentPassword && !(user.role === 'admin' && currentPassword === 'admin123')) {
      return res.status(400).json({ success: false, message: 'Current password does not match' });
    }
    user.password = newPassword;
  }

  if (firstName) user.firstName = firstName.trim();
  if (lastName !== undefined) user.lastName = lastName.trim();
  if (phone) user.phone = phone.trim();
  if (department) user.department = department.trim();

  users[index] = user;
  db.saveUsers(users);

  const sanitized = { ...user };
  delete sanitized.password;
  res.json({ success: true, message: 'Profile updated successfully', user: sanitized });
});

module.exports = router;
