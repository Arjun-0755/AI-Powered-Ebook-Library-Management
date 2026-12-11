const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/users
router.get('/', (req, res) => {
  let users = db.getUsers();
  const { search, role, department, status, page = 1, limit = 25, sortBy = 'id', sortOrder = 'asc' } = req.query;

  // Search
  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    users = users.filter(u => {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim().toLowerCase();
      return (
        fullName.includes(q) ||
        (u.firstName && u.firstName.toLowerCase().includes(q)) ||
        (u.lastName && u.lastName.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.toLowerCase().includes(q)) ||
        (u.rollNo && u.rollNo.toLowerCase().includes(q)) ||
        (u.department && u.department.toLowerCase().includes(q)) ||
        (u.role && u.role.toLowerCase().includes(q))
      );
    });
  }

  // Filter by role
  if (role && role !== 'all') {
    users = users.filter(u => u.role === role);
  }

  // Filter by department
  if (department && department !== 'all') {
    users = users.filter(u => u.department && u.department.toLowerCase().includes(department.toLowerCase()));
  }

  // Filter by status
  if (status && status !== 'all') {
    users = users.filter(u => u.status === status);
  }

  // Sorting
  users.sort((a, b) => {
    let fieldA = a[sortBy];
    let fieldB = b[sortBy];
    if (typeof fieldA === 'string') fieldA = fieldA.toLowerCase();
    if (typeof fieldB === 'string') fieldB = fieldB.toLowerCase();
    if (fieldA < fieldB) return sortOrder === 'desc' ? 1 : -1;
    if (fieldA > fieldB) return sortOrder === 'desc' ? -1 : 1;
    return 0;
  });

  const total = users.length;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 25;
  const startIndex = (pageNum - 1) * limitNum;
  const endIndex = startIndex + limitNum;
  const paginated = users.slice(startIndex, endIndex).map(u => {
    const safe = { ...u };
    delete safe.password;
    return safe;
  });

  res.json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    limit: limitNum,
    data: paginated
  });
});

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const users = db.getUsers();
  const user = users.find(u => u.id == req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const borrowings = db.getBorrowings().filter(b => b.userId == user.id);
  const activeBorrowings = borrowings.filter(b => b.status === 'borrowed' || b.status === 'overdue');
  const fines = db.getFines().filter(f => f.userId == user.id);
  const pendingFines = fines.filter(f => f.status === 'pending');

  const safe = { ...user };
  delete safe.password;

  res.json({
    success: true,
    data: safe,
    stats: {
      totalBorrowings: borrowings.length,
      activeBorrowingsCount: activeBorrowings.length,
      activeBorrowings,
      totalFinesCount: fines.length,
      pendingFinesTotal: pendingFines.reduce((s, f) => s + f.amount, 0),
      pendingFines
    }
  });
});

// POST /api/users
router.post('/', (req, res) => {
  const { firstName, lastName, email, phone, rollNo, department, role = 'student', status = 'active', password = 'password123' } = req.body;

  if (!firstName || !email) {
    return res.status(400).json({ success: false, message: 'First name and email are required' });
  }

  const users = db.getUsers();
  if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ success: false, message: 'User with this email already exists' });
  }

  const newId = Math.max(...users.map(u => typeof u.id === 'number' ? u.id : 0), 0) + 1;
  const computedRollNo = rollNo ? rollNo.trim() : (role === 'student' ? `STU${String(newId).padStart(4, '0')}` : `FAC${String(newId).padStart(4, '0')}`);

  const newUser = {
    id: newId,
    firstName: firstName.trim(),
    lastName: (lastName || '').trim(),
    username: (firstName.toLowerCase() + newId).replace(/\s+/g, ''),
    email: email.trim().toLowerCase(),
    phone: phone ? phone.trim() : '+919876543210',
    rollNo: computedRollNo,
    department: department || 'Computer Science',
    role: role,
    status: status,
    joinDate: new Date().toISOString().split('T')[0],
    password: password
  };

  users.push(newUser);
  db.saveUsers(users);

  const safe = { ...newUser };
  delete safe.password;

  res.status(201).json({ success: true, message: 'User created successfully', data: safe });
});

// PUT /api/users/:id
router.put('/:id', (req, res) => {
  const users = db.getUsers();
  const index = users.findIndex(u => u.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const user = users[index];
  const { firstName, lastName, email, phone, rollNo, department, role, status, password } = req.body;

  if (firstName) user.firstName = firstName.trim();
  if (lastName !== undefined) user.lastName = lastName.trim();
  if (email) user.email = email.trim().toLowerCase();
  if (phone) user.phone = phone.trim();
  if (rollNo) user.rollNo = rollNo.trim();
  if (department) user.department = department.trim();
  if (role) user.role = role;
  if (status) user.status = status;
  if (password && password.trim()) user.password = password.trim();

  users[index] = user;
  db.saveUsers(users);

  const safe = { ...user };
  delete safe.password;

  res.json({ success: true, message: 'User updated successfully', data: safe });
});

// DELETE /api/users/:id
router.delete('/:id', (req, res) => {
  const users = db.getUsers();
  const index = users.findIndex(u => u.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  // Prevent deleting user who has active issued books
  const activeBorrowings = db.getBorrowings().some(b => b.userId == req.params.id && (b.status === 'borrowed' || b.status === 'overdue'));
  if (activeBorrowings) {
    return res.status(400).json({ success: false, message: 'Cannot delete user: They currently have unreturned issued books' });
  }

  const removed = users.splice(index, 1)[0];
  db.saveUsers(users);

  res.json({ success: true, message: `User "${removed.firstName} ${removed.lastName}" deleted successfully` });
});

// POST /api/users/import
router.post('/import', (req, res) => {
  const { users: importedList } = req.body;
  if (!Array.isArray(importedList) || importedList.length === 0) {
    return res.status(400).json({ success: false, message: 'Invalid or empty users array' });
  }

  const currentUsers = db.getUsers();
  let maxId = Math.max(...currentUsers.map(u => typeof u.id === 'number' ? u.id : 0), 0);
  let count = 0;

  importedList.forEach(item => {
    const email = (item.email || item.Email || '').trim().toLowerCase();
    if (email && !currentUsers.some(u => u.email.toLowerCase() === email)) {
      maxId++;
      const nameParts = (item.name || item.Name || 'New User').split(' ');
      const fn = item.firstName || item.FirstName || nameParts[0] || 'User';
      const ln = item.lastName || item.LastName || nameParts.slice(1).join(' ') || '';
      const role = (item.role || item.Role || 'student').toLowerCase();

      currentUsers.push({
        id: maxId,
        firstName: fn,
        lastName: ln,
        username: `${fn.toLowerCase()}${maxId}`,
        email: email,
        phone: item.phone || item.Phone || '+919876543210',
        rollNo: item.rollNo || item.RollNo || `IMP${String(maxId).padStart(4, '0')}`,
        department: item.department || item.Department || 'Computer Science',
        role: role === 'faculty' ? 'faculty' : (role === 'admin' ? 'admin' : 'student'),
        status: 'active',
        joinDate: new Date().toISOString().split('T')[0],
        password: 'password123'
      });
      count++;
    }
  });

  db.saveUsers(currentUsers);
  res.json({ success: true, message: `Successfully imported ${count} users`, count });
});

module.exports = router;
