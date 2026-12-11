const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/receipts
router.get('/', (req, res) => {
  let receipts = db.getReceipts();
  const { search, paymentMethod, userId, page = 1, limit = 20, sortBy = 'id', sortOrder = 'desc' } = req.query;

  // User filter (for Student/Faculty portal)
  if (userId) {
    receipts = receipts.filter(r => r.userId == userId);
  }

  // Search filter
  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    receipts = receipts.filter(r =>
      (r.receiptNumber && r.receiptNumber.toLowerCase().includes(q)) ||
      (r.userName && r.userName.toLowerCase().includes(q)) ||
      (r.userPhone && r.userPhone.includes(q)) ||
      (r.bookTitle && r.bookTitle.toLowerCase().includes(q)) ||
      (r.transactionId && r.transactionId.toLowerCase().includes(q)) ||
      (r.reason && r.reason.toLowerCase().includes(q))
    );
  }

  // Payment method filter
  if (paymentMethod && paymentMethod !== 'all') {
    receipts = receipts.filter(r => r.paymentMethod && r.paymentMethod.toLowerCase().includes(paymentMethod.toLowerCase()));
  }

  // Sort
  receipts.sort((a, b) => {
    let aVal = a[sortBy];
    let bVal = b[sortBy];
    if (typeof aVal === 'string') aVal = aVal.toLowerCase();
    if (typeof bVal === 'string') bVal = bVal.toLowerCase();
    if (aVal < bVal) return sortOrder === 'desc' ? 1 : -1;
    if (aVal > bVal) return sortOrder === 'desc' ? -1 : 1;
    return 0;
  });

  const total = receipts.length;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const startIndex = (pageNum - 1) * limitNum;
  const paginated = receipts.slice(startIndex, startIndex + limitNum);

  const totalRevenue = receipts.reduce((sum, r) => sum + (parseInt(r.amount) || 0), 0);
  const todayStr = new Date().toISOString().split('T')[0];
  const todayRevenue = receipts.filter(r => r.paidDate === todayStr).reduce((sum, r) => sum + (parseInt(r.amount) || 0), 0);

  res.json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    limit: limitNum,
    totalRevenue,
    todayRevenue,
    data: paginated
  });
});

// GET /api/receipts/:id
router.get('/:id', (req, res) => {
  const receipts = db.getReceipts();
  const receipt = receipts.find(r => r.id == req.params.id || r.receiptNumber === req.params.id);
  if (!receipt) {
    return res.status(404).json({ success: false, message: 'Receipt not found' });
  }

  res.json({ success: true, data: receipt });
});

// POST /api/receipts
router.post('/', (req, res) => {
  const { fineId, userId, userName, userPhone, bookTitle, amount, reason, paymentMethod } = req.body;

  if (!userName || !amount) {
    return res.status(400).json({ success: false, message: 'User name and amount are required' });
  }

  const receipts = db.getReceipts();
  const newId = Math.max(...receipts.map(r => typeof r.id === 'number' ? r.id : 0), 0) + 1;
  const receiptNumber = `REC-2026-${String(10000 + newId)}`;

  const newReceipt = {
    id: newId,
    receiptNumber,
    fineId: fineId || null,
    userId: userId || null,
    userName: userName.trim(),
    userPhone: userPhone || 'N/A',
    bookTitle: bookTitle || 'Library Administrative Fee',
    amount: parseInt(amount) || 0,
    reason: reason || 'Library dues clearance',
    paymentMethod: paymentMethod || 'Cash',
    transactionId: `TXN-${Math.floor(100000000 + Math.random() * 900000000)}`,
    paidDate: new Date().toISOString().split('T')[0],
    issuedBy: 'Athena Central Library Accounts Desk',
    status: 'completed',
    notes: 'Official fee payment confirmation receipt.'
  };

  receipts.unshift(newReceipt);
  db.saveReceipts(receipts);

  res.status(201).json({ success: true, message: 'Receipt issued successfully', data: newReceipt });
});

module.exports = router;
