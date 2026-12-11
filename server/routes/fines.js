const express = require('express');
const router = express.Router();
const db = require('../db');
const { validStr, resolveUser } = require('../helpers/circulation');

// GET /api/fines
router.get('/', (req, res) => {
  const users = db.getUsers();
  const usersMap = new Map(users.map(u => [String(u.id), u]));
  let fines = db.getFines().map(f => {
    const u = usersMap.get(String(f.userId)) || resolveUser(users, f);
    return {
      ...f,
      userRollNo: validStr(f.userRollNo) || (u && validStr(u.rollNo)) || 'N/A',
      userDepartment: validStr(f.userDepartment) || (u && validStr(u.department)) || 'N/A'
    };
  });
  const { status, search, userId, page = 1, limit = 25 } = req.query;

  if (userId) {
    fines = fines.filter(f => f.userId == userId);
  }

  if (status && status !== 'all') {
    fines = fines.filter(f => f.status === status);
  }

  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    fines = fines.filter(f =>
      (f.userName && f.userName.toLowerCase().includes(q)) ||
      (f.userPhone && f.userPhone.toLowerCase().includes(q)) ||
      (f.userRollNo && f.userRollNo.toLowerCase().includes(q)) ||
      (f.userDepartment && f.userDepartment.toLowerCase().includes(q)) ||
      (f.bookTitle && f.bookTitle.toLowerCase().includes(q)) ||
      (f.reason && f.reason.toLowerCase().includes(q))
    );
  }

  fines.sort((a, b) => b.id - a.id);

  const total = fines.length;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 25;
  const startIndex = (pageNum - 1) * limitNum;
  const paginated = fines.slice(startIndex, startIndex + limitNum);

  const pendingFinesList = fines.filter(f => f.status === 'pending');
  const paidFinesList = fines.filter(f => f.status === 'paid');
  const pendingTotal = pendingFinesList.reduce((s, f) => s + f.amount, 0);
  const paidTotal = paidFinesList.reduce((s, f) => s + f.amount, 0);

  res.json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    limit: limitNum,
    pendingTotal,
    paidTotal,
    pendingCount: pendingFinesList.length,
    paidCount: paidFinesList.length,
    data: paginated
  });
});

// POST /api/fines
router.post('/', (req, res) => {
  const { userId, bookId, amount, reason, sendWhatsApp } = req.body;

  if (!userId || !amount || !reason) {
    return res.status(400).json({ success: false, message: 'User, amount, and reason are required' });
  }

  const users = db.getUsers();
  const user = users.find(u => u.id == userId);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  let bookTitle = 'General Library Fine';
  if (bookId) {
    const book = db.getBooks().find(b => b.id == bookId);
    if (book) bookTitle = book.title;
  }

  const fines = db.getFines();
  const newId = Math.max(...fines.map(f => typeof f.id === 'number' ? f.id : 0), 0) + 1;

  const newFine = {
    id: newId,
    userId: user.id,
    bookId: bookId || null,
    borrowingId: null,
    userName: `${user.firstName} ${user.lastName}`,
    userPhone: user.phone,
    userRollNo: user.rollNo || 'N/A',
    userDepartment: user.department || 'N/A',
    bookTitle: bookTitle,
    amount: parseInt(amount) || 10,
    reason: reason.trim(),
    status: 'pending',
    date: new Date().toISOString().split('T')[0]
  };

  fines.unshift(newFine);
  db.saveFines(fines);

  // Alert
  const alerts = db.getAlerts();
  alerts.unshift({
    id: Date.now(),
    type: 'fine',
    title: 'Fine Incurred',
    message: `A fine of ₹${newFine.amount} was recorded for ${user.firstName} ${user.lastName}. Reason: ${newFine.reason}`,
    userId: user.id,
    userName: `${user.firstName} ${user.lastName}`,
    userPhone: user.phone,
    date: newFine.date,
    read: false,
    priority: 'medium'
  });
  db.saveAlerts(alerts);

  res.status(201).json({ success: true, message: 'Fine recorded successfully', data: newFine });
});

// PUT /api/fines/:id/pay
router.put('/:id/pay', (req, res) => {
  const fines = db.getFines();
  const index = fines.findIndex(f => f.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Fine record not found' });
  }

  const { paymentMethod = 'UPI / QR Code', notes } = req.body || {};
  const paidDate = new Date().toISOString().split('T')[0];
  const receiptNumber = `REC-2026-${Date.now().toString().slice(-6)}`;

  fines[index].status = 'paid';
  fines[index].paidDate = paidDate;
  fines[index].receiptNumber = receiptNumber;
  fines[index].paymentMethod = paymentMethod;
  db.saveFines(fines);

  // Automatically record receipt in receipts.json
  const users = db.getUsers();
  const fineUser = resolveUser(users, fines[index]);
  const receipts = db.getReceipts();
  const newReceiptId = Math.max(...receipts.map(r => typeof r.id === 'number' ? r.id : 0), 0) + 1;
  const newReceipt = {
    id: newReceiptId,
    receiptNumber: receiptNumber,
    fineId: fines[index].id,
    userId: fines[index].userId,
    userName: fines[index].userName,
    userPhone: fines[index].userPhone,
    userRollNo: validStr(fines[index].userRollNo) || (fineUser && validStr(fineUser.rollNo)) || 'N/A',
    userDepartment: validStr(fines[index].userDepartment) || (fineUser && validStr(fineUser.department)) || 'N/A',
    bookTitle: fines[index].bookTitle,
    amount: fines[index].amount,
    reason: fines[index].reason,
    paymentMethod: paymentMethod,
    transactionId: `TXN-${Math.floor(100000000 + Math.random() * 900000000)}`,
    paidDate: paidDate,
    issuedBy: 'Athena Central Library Accounts Desk',
    status: 'completed',
    notes: notes || 'Official fee clearance receipt for overdue fine.'
  };
  receipts.unshift(newReceipt);
  db.saveReceipts(receipts);

  // Alert record
  const alerts = db.getAlerts();
  alerts.unshift({
    id: Date.now(),
    type: 'fine',
    title: 'Fine Payment Received',
    message: `Payment of ₹${fines[index].amount} received for ${fines[index].userName}. Receipt: ${receiptNumber}`,
    userId: fines[index].userId,
    userName: fines[index].userName,
    userPhone: fines[index].userPhone,
    date: paidDate,
    read: false,
    priority: 'low'
  });
  db.saveAlerts(alerts);

  res.json({
    success: true,
    message: `Fine #${fines[index].id} of ₹${fines[index].amount} marked as PAID. Receipt: ${receiptNumber}`,
    data: fines[index],
    receipt: newReceipt
  });
});

// DELETE /api/fines/:id
router.delete('/:id', (req, res) => {
  const fines = db.getFines();
  const index = fines.findIndex(f => f.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Fine record not found' });
  }

  const removed = fines.splice(index, 1)[0];
  db.saveFines(fines);

  res.json({ success: true, message: `Fine #${removed.id} waived/removed successfully` });
});

module.exports = router;
