const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const session = require('express-session');
require('dotenv').config();

const db = require('./server/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure upload folders
const uploadDirs = ['uploads', 'uploads/images', 'uploads/pdfs', 'uploads/newspapers', 'uploads/videos'];
uploadDirs.forEach(dir => {
  const p = path.join(__dirname, dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'athena-unified-library-secret-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 hours
}));

// Static uploads (covers, pdfs, newspapers)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Fallback to E Book uploads if any file remains there
app.use('/uploads', express.static(path.join(__dirname, 'E Book', 'uploads')));

// Mount API Routes
app.use('/api/auth', require('./server/routes/auth'));
app.use('/api/books', require('./server/routes/books'));
app.use('/api/users', require('./server/routes/users'));
app.use('/api/borrowings', require('./server/routes/borrowings'));
app.use('/api/fines', require('./server/routes/fines'));
app.use('/api/receipts', require('./server/routes/receipts'));
app.use('/api/ebooks', require('./server/routes/ebooks'));
app.use('/api/notifications', require('./server/routes/notifications'));
app.use('/api/ai', require('./server/routes/ai'));
app.use('/api/analytics', require('./server/routes/analytics'));
app.use('/api/settings', require('./server/routes/settings'));
const newspapersRoute = require('./server/routes/newspapers');
app.use('/api/newspapers', newspapersRoute);

// System Health Endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'Unified Enterprise Library Management System',
    version: '4.0.0',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend static files from /public
app.use(express.static(path.join(__dirname, 'public')));

// SPA Catch-all: Route all other requests to index.html
app.use((req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.send(`<!DOCTYPE html><html><head><title>Library Management System</title></head><body><h1>Unified Library Management System</h1><p>Frontend loading...</p></body></html>`);
  }
});

// Automated due date & overdue reminder background checker
function checkOverdueAndReminders() {
  try {
    const settings = db.getSettings();
    if (!settings.autoReminders) return;

    const today = new Date();
    const borrowings = db.getBorrowings();
    const alerts = db.getAlerts();
    const finePerDay = settings.finePerDay || 10;
    const daysThreshold = settings.daysBeforeDue || 3;
    let updated = false;
    let alertsChanged = false;

    borrowings.forEach(b => {
      if (b.status === 'borrowed') {
        const dueDate = new Date(b.dueDate);
        const diffDays = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

        if (today > dueDate) {
          // OVERDUE
          b.status = 'overdue';
          updated = true;
          const overdueDays = Math.ceil((today - dueDate) / (1000 * 60 * 60 * 24));
          const exists = alerts.some(a => a.userId == b.userId && a.type === 'overdue' 
            && a.title.includes(b.bookTitle) && a.date === today.toISOString().split('T')[0]);
          if (!exists) {
            alerts.unshift({
              id: Date.now() + Math.random(),
              type: 'overdue',
              title: `Overdue: ${b.bookTitle}`,
              message: `Book "${b.bookTitle}" is ${overdueDays} day(s) overdue. Estimated fine: ₹${overdueDays * finePerDay}`,
              userId: b.userId,
              userName: b.borrowerName,
              userPhone: b.borrowerPhone,
              date: today.toISOString().split('T')[0],
              read: false,
              priority: 'high'
            });
            alertsChanged = true;
          }
        } else if (diffDays >= 0 && diffDays <= daysThreshold) {
          // DUE SOON
          const exists = alerts.some(a => a.type === 'reminder' && a.userId == b.userId
            && a.title.includes('Due Soon') && a.title.includes(b.bookTitle)
            && a.date === today.toISOString().split('T')[0]);
          if (!exists) {
            alerts.unshift({
              id: Date.now() + Math.random(),
              type: 'reminder',
              title: `Due Soon: ${b.bookTitle}`,
              message: `Book "${b.bookTitle}" is due in ${diffDays} day(s) on ${b.dueDate}. Please return or renew.`,
              userId: b.userId,
              userName: b.borrowerName,
              userPhone: b.borrowerPhone,
              date: today.toISOString().split('T')[0],
              read: false,
              priority: 'medium'
            });
            alertsChanged = true;
          }
        }
      }
    });

    if (updated) db.saveBorrowings(borrowings);
    if (alertsChanged) db.saveAlerts(alerts);
    
    console.log(`[${new Date().toLocaleTimeString()}] Background check: overdue & due-soon reminders processed`);
  } catch (err) {
    console.error('Background reminder check error:', err.message);
  }
}

// Run check on startup and every 30 minutes
checkOverdueAndReminders();
setInterval(checkOverdueAndReminders, 30 * 60 * 1000);

// Auto-generate daily AI newspaper editions on startup and every 6 hours
if (typeof newspapersRoute.ensureDailyNewspapers === 'function') {
  newspapersRoute.ensureDailyNewspapers().catch(err => console.error('Daily newspaper auto-gen error:', err.message));
  setInterval(() => {
    newspapersRoute.ensureDailyNewspapers().catch(err => console.error('Daily newspaper cron error:', err.message));
  }, 6 * 60 * 60 * 1000);
}

// Start server with graceful error handling
const server = app.listen(PORT, () => {
  const totalUsers = db.getUsers().length;
  const books = db.getBooks();
  const physicalCount = books.filter(b => b.type === 'physical' && !b.pdf).length;
  const ebookCount = books.filter(b => b.type === 'ebook' || !!b.pdf).length;

  console.log(`================================================================`);
  console.log(`📚 ATHENA CENTRAL — UNIFIED LIBRARY & E-BOOK PLATFORM v4.0`);
  console.log(`🌐 Server Running at: http://localhost:${PORT}`);
  console.log(`⚡ REST APIs Available at: http://localhost:${PORT}/api/`);
  console.log(`👥 Database Loaded: ${totalUsers.toLocaleString()} Users, ${books.length} Books (${physicalCount} Physical, ${ebookCount} E-Books)`);
  console.log(`🤖 AI Chatbot Assistant & Recommendation Engine Active`);
  console.log(`📱 WhatsApp Web Automation Ready`);
  console.log(`================================================================`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`⚠️ Port ${PORT} is already in use. Another backend server instance may already be running.`);
    process.exit(1);
  }
  console.error('Server startup error:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

process.on('SIGINT', () => {
  console.log('\nShutting down Athena Central backend server...');
  server.close(() => process.exit(0));
});
