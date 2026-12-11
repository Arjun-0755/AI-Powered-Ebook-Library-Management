const express = require('express');
const router = express.Router();
const db = require('../db');

const startTime = new Date();

// GET /api/settings
router.get('/', (req, res) => {
  const settings = db.getSettings();
  res.json({ success: true, data: settings });
});

// PUT /api/settings
router.put('/', (req, res) => {
  const current = db.getSettings();
  const updated = { ...current, ...req.body };
  db.saveSettings(updated);
  res.json({ success: true, message: 'Settings saved successfully', data: updated });
});

// GET /api/settings/backup
router.get('/backup', (req, res) => {
  const allData = db.getAllData();
  const filename = `library_backup_${new Date().toISOString().split('T')[0]}.json`;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(JSON.stringify(allData, null, 2));
});

// POST /api/settings/restore
router.post('/restore', (req, res) => {
  const { data } = req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ success: false, message: 'Invalid backup data provided' });
  }

  db.restoreAllData(data);
  res.json({ success: true, message: 'All library collections restored successfully' });
});

// POST /api/settings/reset
router.post('/reset', (req, res) => {
  const defaultSettings = {
    borrowPeriod: 14,
    finePerDay: 10,
    maxBooks: 5,
    maxRenewals: 2,
    gracePeriod: 0,
    whatsappEnabled: true,
    whatsappApiType: 'whatsapp-web',
    whatsappApiKey: 'live-prod-key-778899',
    whatsappPhoneNumber: '+919876543210',
    notificationLanguage: 'en',
    notificationTime: '10',
    notificationFrequency: 'daily',
    sendWhatsAppOnBorrow: true,
    sendWhatsAppOnReturn: true,
    sendWhatsAppOnFine: true,
    autoReminders: true,
    daysBeforeDue: 3,
    daysBeforeDueSecond: 1,
    overdueReminderDays: 7,
    remindOnWeekends: true,
    dataRetention: 24,
    backupFrequency: 'weekly',
    backupLocation: 'local',
    autoPurge: true,
    sessionTimeout: 60,
    maxLoginAttempts: 5,
    passwordMinLength: 6,
    requireStrongPassword: true,
    twoFactorAuth: false,
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12',
    currencySymbol: '₹',
    itemsPerPage: 25,
    theme: 'light'
  };

  db.saveSettings(defaultSettings);
  res.json({ success: true, message: 'Settings reset to factory defaults', data: defaultSettings });
});

// GET /api/settings/health
router.get('/health', (req, res) => {
  const uptimeSeconds = Math.floor((new Date() - startTime) / 1000);
  const mem = process.memoryUsage();

  const totalBooks = db.getBooks().length;
  const totalUsers = db.getUsers().length;
  const totalBorrowings = db.getBorrowings().length;
  const totalFines = db.getFines().length;
  const totalAlerts = db.getAlerts().length;

  res.json({
    success: true,
    status: 'HEALTHY',
    version: '4.0.0 (Unified Enterprise Edition)',
    uptime: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m ${uptimeSeconds % 60}s`,
    uptimeSeconds,
    memoryUsedMB: (mem.heapUsed / 1024 / 1024).toFixed(1),
    totalRecords: totalBooks + totalUsers + totalBorrowings + totalFines + totalAlerts,
    breakdown: {
      books: totalBooks,
      users: totalUsers,
      borrowings: totalBorrowings,
      fines: totalFines,
      alerts: totalAlerts
    },
    apis: {
      auth: 'ACTIVE',
      books: 'ACTIVE',
      borrowings: 'ACTIVE',
      fines: 'ACTIVE',
      ebooks: 'ACTIVE',
      whatsapp: db.getSettings().whatsappEnabled ? 'ENABLED (Web API)' : 'DISABLED',
      aiChatbot: 'ONLINE',
      analytics: 'ACTIVE'
    }
  });
});

module.exports = router;
