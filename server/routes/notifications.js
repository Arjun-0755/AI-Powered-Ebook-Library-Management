const express = require('express');
const router = express.Router();
const db = require('../db');

function dayDiffFromToday(dateStr) {
  if (!dateStr) return null;
  const todayStr = new Date().toISOString().split('T')[0];
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();
  const targetMs = new Date(`${String(dateStr).split('T')[0]}T00:00:00Z`).getTime();
  if (isNaN(targetMs)) return null;
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

// GET /api/notifications
router.get('/', (req, res) => {
  const alerts = db.getAlerts();
  const { userId, type, limit = 50 } = req.query;
  let filtered = [...alerts];

  if (userId) {
    filtered = filtered.filter(a => !a.userId || a.userId == userId);
  }

  if (type && type !== 'all') {
    filtered = filtered.filter(a => a.type === type);
  }

  const unreadCount = alerts.filter(a => !a.read).length;

  res.json({
    success: true,
    total: filtered.length,
    unreadCount,
    data: filtered.slice(0, parseInt(limit) || 50)
  });
});

// PUT /api/notifications/mark-read/:id
router.put('/mark-read/:id', (req, res) => {
  const alerts = db.getAlerts();
  const alert = alerts.find(a => a.id == req.params.id);
  if (alert) {
    alert.read = true;
    db.saveAlerts(alerts);
  }
  res.json({ success: true, message: 'Alert marked as read' });
});

// PUT /api/notifications/mark-all-read
router.put('/mark-all-read', (req, res) => {
  const alerts = db.getAlerts();
  alerts.forEach(a => { a.read = true; });
  db.saveAlerts(alerts);
  res.json({ success: true, message: 'All alerts marked as read' });
});

// GET /api/notifications/whatsapp/templates
router.get('/whatsapp/templates', (req, res) => {
  const templates = {
    dueSoon: 'Dear {name},\n\nYour borrowed book "{bookTitle}" is due in 3 days on {dueDate}. Please return or renew it to avoid late fees.\n\nThank you,\nAthena Central Library Circulation Desk',
    dueToday: 'URGENT REMINDER: Dear {name},\n\nYour library book "{bookTitle}" is DUE TODAY ({dueDate})! Please return it before 8:00 PM.\n\nAthena Central Library',
    overdue: '🚨 OVERDUE NOTICE: Dear {name},\n\nYour book "{bookTitle}" is OVERDUE by {days} day(s). Accumulated fine is ₹{fineAmount}. Please return the book immediately to prevent account suspension.\n\nAthena Central Library Admin',
    fine: '💰 PENDING FINE NOTICE: Dear {name},\n\nYou have an unpaid library fine of ₹{amount} ({reason}). Kindly clear your dues at the library counter.\n\nThank you,\nAthena Central Library Management',
    welcome: '🎉 Welcome to Athena Central Library, {name}!\n\nYour library portal account is active. Explore thousands of physical textbooks, research papers, and digital e-books anytime.\n\nHappy Reading!'
  };
  res.json({ success: true, data: templates });
});

// POST /api/notifications/whatsapp/send
router.post('/whatsapp/send', (req, res) => {
  const { phone, message, userId, userName } = req.body;
  if (!phone || !message) {
    return res.status(400).json({ success: false, message: 'Phone number and message are required' });
  }

  // Clean phone number
  let cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone.startsWith('91') && cleanPhone.length === 10) {
    cleanPhone = '91' + cleanPhone;
  }

  const encodedMsg = encodeURIComponent(message);
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodedMsg}`;

  // Log to whatsapp-log
  const log = db.getWhatsappLog();
  const entry = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    phone: '+' + cleanPhone,
    userId: userId || null,
    userName: userName || 'Student / Faculty',
    message: message.length > 80 ? message.substring(0, 80) + '...' : message,
    status: 'sent',
    type: 'whatsapp-web'
  };
  log.unshift(entry);
  if (log.length > 200) log.pop();
  db.saveWhatsappLog(log);

  res.json({
    success: true,
    message: `WhatsApp message ready for ${phone}`,
    url: waUrl,
    logEntry: entry
  });
});

// POST /api/notifications/whatsapp/bulk
router.post('/whatsapp/bulk', (req, res) => {
  const { targetGroup, message, userIds } = req.body;
  if (!message || message.trim() === '') {
    return res.status(400).json({ success: false, message: 'Message text is required' });
  }

  const users = db.getUsers();
  let recipients = [];

  if (userIds && Array.isArray(userIds) && userIds.length > 0) {
    recipients = users.filter(u => userIds.includes(u.id));
  } else if (targetGroup === 'students') {
    recipients = users.filter(u => u.role === 'student' && u.status === 'active');
  } else if (targetGroup === 'faculty') {
    recipients = users.filter(u => u.role === 'faculty' && u.status === 'active');
  } else if (targetGroup === 'admins') {
    recipients = users.filter(u => u.role === 'admin' && u.status === 'active');
  } else if (targetGroup === 'overdue') {
    const overdueUserIds = [...new Set(db.getBorrowings().filter(b => b.status === 'overdue' || (b.status === 'borrowed' && (dayDiffFromToday(b.dueDate) ?? 0) < 0)).map(b => b.userId))];
    recipients = users.filter(u => overdueUserIds.some(id => String(id) === String(u.id)));
  } else if (targetGroup === 'dueSoon') {
    const threshold = (db.getSettings().daysBeforeDue) || 3;
    const dueSoonUserIds = [...new Set(db.getBorrowings().filter(b => {
      if (b.status !== 'borrowed') return false;
      const diff = dayDiffFromToday(b.dueDate);
      return diff !== null && diff >= 0 && diff <= threshold;
    }).map(b => b.userId))];
    recipients = users.filter(u => dueSoonUserIds.some(id => String(id) === String(u.id)));
  } else {
    recipients = users.filter(u => u.status === 'active').slice(0, 50);
  }

  const log = db.getWhatsappLog();
  recipients.slice(0, 10).forEach(u => {
    log.unshift({
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      phone: u.phone,
      userId: u.id,
      userName: `${u.firstName} ${u.lastName}`,
      message: message.substring(0, 80) + '...',
      status: 'sent',
      type: 'bulk-whatsapp'
    });
  });
  db.saveWhatsappLog(log);

  res.json({
    success: true,
    message: `Bulk WhatsApp dispatched to ${recipients.length} recipients`,
    recipientCount: recipients.length
  });
});

// GET /api/notifications/whatsapp/log
router.get('/whatsapp/log', (req, res) => {
  const log = db.getWhatsappLog();
  res.json({ success: true, count: log.length, data: log.slice(0, 50) });
});

// GET /api/notifications/due-soon
router.get('/due-soon', (req, res) => {
  const settings = db.getSettings();
  const daysThreshold = parseInt(req.query.days) || settings.daysBeforeDue || 3;
  const borrowings = db.getBorrowings().filter(b => {
    if (b.status !== 'borrowed') return false;
    const diff = dayDiffFromToday(b.dueDate);
    return diff !== null && diff >= 0 && diff <= daysThreshold;
  }).map(b => ({
    ...b,
    daysLeft: dayDiffFromToday(b.dueDate)
  }));
  res.json({ success: true, count: borrowings.length, data: borrowings });
});

// GET /api/notifications/overdue
router.get('/overdue', (req, res) => {
  const settings = db.getSettings();
  const finePerDay = settings.finePerDay || 10;
  const overdue = db.getBorrowings()
    .filter(b => b.status === 'overdue' || (b.status === 'borrowed' && (dayDiffFromToday(b.dueDate) ?? 0) < 0))
    .map(b => {
      const diff = dayDiffFromToday(b.dueDate);
      const days = diff !== null ? Math.max(1, -diff) : 1;
      return { ...b, overdueDays: days, estimatedFine: days * finePerDay };
    });
  res.json({ success: true, count: overdue.length, data: overdue });
});

// POST /api/notifications/notify-due-soon
router.post('/notify-due-soon', (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const settings = db.getSettings();
  const daysThreshold = parseInt((req.body && req.body.days) || settings.daysBeforeDue) || 3;
  const borrowings = db.getBorrowings().filter(b => {
    if (b.status !== 'borrowed') return false;
    const diff = dayDiffFromToday(b.dueDate);
    return diff !== null && diff >= 0 && diff <= daysThreshold;
  });

  const alerts = db.getAlerts();
  let newCount = 0;
  borrowings.forEach(b => {
    const daysLeft = dayDiffFromToday(b.dueDate);
    const existing = alerts.some(a => a.type === 'reminder' && String(a.userId) === String(b.userId)
      && a.title && a.title.includes('Due Soon') && a.title.includes(b.bookTitle)
      && a.date === todayStr);
    if (!existing) {
      alerts.unshift({
        id: Date.now() + Math.random(),
        type: 'reminder',
        title: `Due Soon: ${b.bookTitle}`,
        message: `Book "${b.bookTitle}" is due in ${daysLeft} day(s) on ${b.dueDate}. Please return or renew.`,
        userId: b.userId,
        userName: b.borrowerName,
        userPhone: b.borrowerPhone,
        date: todayStr,
        read: false,
        priority: 'medium'
      });
      newCount++;
    }
  });
  if (newCount > 0) db.saveAlerts(alerts);
  res.json({
    success: true,
    newCount,
    affected: borrowings.length,
    message: borrowings.length === 0
      ? `No books due within the next ${daysThreshold} day(s).`
      : `Due-soon alerts processed for ${borrowings.length} book(s) (${newCount} new alert(s) created).`
  });
});

// POST /api/notifications/notify-overdue
router.post('/notify-overdue', (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const allBorrowings = db.getBorrowings();
  const borrowings = allBorrowings.filter(b =>
    b.status === 'overdue' || (b.status === 'borrowed' && (dayDiffFromToday(b.dueDate) ?? 0) < 0)
  );
  const alerts = db.getAlerts();
  const settings = db.getSettings();
  const finePerDay = settings.finePerDay || 10;
  let updated = 0;
  let newCount = 0;

  borrowings.forEach(b => {
    if (b.status === 'borrowed') {
      b.status = 'overdue';
      updated++;
    }
    const diff = dayDiffFromToday(b.dueDate);
    const days = diff !== null ? Math.max(1, -diff) : 1;
    const existing = alerts.some(a => a.type === 'overdue' && String(a.userId) === String(b.userId)
      && a.title && a.title.includes(b.bookTitle) && a.date === todayStr);
    if (!existing) {
      alerts.unshift({
        id: Date.now() + Math.random(),
        type: 'overdue',
        title: `Overdue: ${b.bookTitle}`,
        message: `Book "${b.bookTitle}" is ${days} day(s) overdue. Estimated fine: ₹${days * finePerDay}`,
        userId: b.userId,
        userName: b.borrowerName,
        userPhone: b.borrowerPhone,
        date: todayStr,
        read: false,
        priority: 'high'
      });
      newCount++;
    }
  });
  if (updated > 0) db.saveBorrowings(allBorrowings);
  if (newCount > 0) db.saveAlerts(alerts);
  res.json({
    success: true,
    newCount,
    updated,
    affected: borrowings.length,
    message: borrowings.length === 0
      ? 'No overdue books found.'
      : `Overdue notifications processed for ${borrowings.length} record(s) (${newCount} new alert(s), ${updated} status updated).`
  });
});

module.exports = router;
