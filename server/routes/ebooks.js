const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { validStr, resolveUser, issueBookInMemory } = require('../helpers/circulation');

// GET /api/ebooks
router.get('/', (req, res) => {
  const books = db.getBooks().filter(b => b.type === 'ebook' || !!b.pdf);
  const { department, search } = req.query;
  let results = [...books];

  if (department && department !== 'all') {
    results = results.filter(b => b.department && b.department.toLowerCase().includes(department.toLowerCase()));
  }

  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    results = results.filter(b =>
      (b.title && b.title.toLowerCase().includes(q)) ||
      (b.author && b.author.toLowerCase().includes(q)) ||
      (b.description && b.description.toLowerCase().includes(q))
    );
  }

  res.json({
    success: true,
    count: results.length,
    data: results
  });
});

// GET /api/ebooks/file/:filename
router.get('/file/:filename', (req, res) => {
  const rawParam = req.params.filename;
  const decoded = decodeURIComponent(rawParam);
  const filename = path.basename(decoded);

  const candidates = [
    path.join(__dirname, '..', '..', 'uploads', 'pdfs', filename),
    path.join(__dirname, '..', '..', 'uploads', filename),
    path.join(__dirname, '..', '..', 'uploads', 'newspapers', filename),
    path.join(__dirname, '..', '..', 'E Book', 'uploads', 'pdfs', filename),
    path.join(__dirname, '..', '..', 'E Book', 'uploads', filename),
    path.join(__dirname, '..', 'uploads', 'pdfs', filename)
  ];

  for (const fp of candidates) {
    if (fs.existsSync(fp)) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="' + encodeURIComponent(filename) + '"');
      return res.sendFile(path.resolve(fp));
    }
  }

  return res.status(404).json({ success: false, message: 'PDF file not found on server' });
});

// GET /api/ebooks/download/:filename
router.get('/download/:filename', (req, res) => {
  const rawParam = req.params.filename;
  const decoded = decodeURIComponent(rawParam);
  const filename = path.basename(decoded);

  const candidates = [
    path.join(__dirname, '..', '..', 'uploads', 'pdfs', filename),
    path.join(__dirname, '..', '..', 'uploads', filename),
    path.join(__dirname, '..', '..', 'uploads', 'newspapers', filename),
    path.join(__dirname, '..', '..', 'E Book', 'uploads', 'pdfs', filename),
    path.join(__dirname, '..', '..', 'E Book', 'uploads', filename)
  ];

  for (const fp of candidates) {
    if (fs.existsSync(fp)) {
      // Record download history
      const downloads = db.getDownloadHistory();
      downloads.unshift({
        filename,
        downloadedAt: new Date().toISOString(),
        userId: req.session ? req.session.userId : null
      });
      db.saveDownloadHistory(downloads);

      return res.download(path.resolve(fp), filename);
    }
  }

  return res.status(404).json({ success: false, message: 'PDF file not found for download' });
});

// GET /api/ebooks/thumbnail/:filename
router.get('/thumbnail/:filename', (req, res) => {
  const rawParam = req.params.filename;
  const decoded = decodeURIComponent(rawParam);
  const filename = path.basename(decoded);

  const candidates = [
    path.join(__dirname, '..', '..', 'uploads', 'images', filename),
    path.join(__dirname, '..', '..', 'uploads', filename),
    path.join(__dirname, '..', '..', 'E Book', 'uploads', 'images', filename),
    path.join(__dirname, '..', '..', 'E Book', 'uploads', filename)
  ];

  for (const fp of candidates) {
    if (fs.existsSync(fp)) {
      const ext = path.extname(fp).toLowerCase();
      const mimeTypes = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif'
      };
      res.setHeader('Content-Type', mimeTypes[ext] || 'image/jpeg');
      return res.sendFile(path.resolve(fp));
    }
  }

  // Graceful SVG fallback
  res.setHeader('Content-Type', 'image/svg+xml');
  return res.send(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400">
    <rect width="100%" height="100%" fill="#1e293b"/>
    <rect x="15" y="15" width="270" height="370" rx="8" fill="#334155" stroke="#3b82f6" stroke-width="2"/>
    <circle cx="150" cy="140" r="45" fill="#2563eb" opacity="0.8"/>
    <text x="150" y="150" font-family="Arial, sans-serif" font-size="32" fill="#ffffff" text-anchor="middle">📖</text>
    <text x="150" y="230" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#f8fafc" text-anchor="middle">Athena E-Library</text>
    <text x="150" y="260" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8" text-anchor="middle">Academic Digital Textbook</text>
    <rect x="75" y="300" width="150" height="28" rx="6" fill="#2563eb"/>
    <text x="150" y="319" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff" text-anchor="middle">READ ONLINE</text>
  </svg>`);
});

// GET /api/ebooks/domains
router.get('/domains', (req, res) => {
  const domains = db.getDomains();
  res.json({ success: true, data: domains });
});

// GET /api/ebooks/domain/:id
router.get('/domain/:id', (req, res) => {
  const domains = db.getDomains();
  const domainKey = Object.keys(domains).find(k => k.toLowerCase() === req.params.id.toLowerCase());
  if (!domainKey) {
    return res.status(404).json({ success: false, message: 'Domain not found' });
  }

  const domainData = domains[domainKey];
  const domainPdfs = db.getDomainPdfs()[domainKey] || [];
  const domainVideos = db.getDomainVideos()[domainKey] || [];

  res.json({
    success: true,
    domain: domainKey,
    details: domainData,
    materials: domainPdfs,
    videos: domainVideos
  });
});

// POST /api/ebooks/track-session
router.post('/track-session', (req, res) => {
  const { bookId, durationSeconds, pageNumber } = req.body;
  const sessions = db.getReadingSessions();
  sessions.unshift({
    id: Date.now(),
    bookId,
    durationSeconds: parseInt(durationSeconds) || 60,
    pageNumber: pageNumber || 1,
    userId: req.session ? req.session.userId : null,
    timestamp: new Date().toISOString()
  });
  db.saveReadingSessions(sessions);
  res.json({ success: true });
});

// POST /api/ebooks/request
router.post('/request', (req, res) => {
  const { title, author, department, reason, userId } = req.body;
  if (!title) return res.status(400).json({ success: false, message: 'Book title is required' });

  const users = db.getUsers();
  const targetUserId = userId || (req.session ? req.session.userId : null);
  const user = targetUserId ? users.find(u => u.id == targetUserId) : null;

  const requests = db.getBookRequests();
  const newReq = {
    id: Date.now(),
    title: title.trim(),
    author: (author || '').trim(),
    department: department || (user ? user.department : 'General'),
    reason: reason || 'Academic Study',
    userId: user ? user.id : null,
    userRollNo: user ? user.rollNo : 'N/A',
    userDepartment: user ? user.department : (department || 'General'),
    userRole: user ? user.role : 'student',
    requestedBy: user ? `${user.firstName} ${user.lastName}` : (req.session && req.session.userName ? req.session.userName : 'Student User'),
    requestedAt: new Date().toISOString(),
    status: 'pending'
  };

  requests.unshift(newReq);
  db.saveBookRequests(requests);

  res.status(201).json({ success: true, message: 'Book request submitted to the librarian', data: newReq });
});

// GET /api/ebooks/requests
router.get('/requests', (req, res) => {
  const { userId, status } = req.query;
  const users = db.getUsers();
  const usersMap = new Map(users.map(u => [String(u.id), u]));
  let requests = db.getBookRequests().map(r => {
    const u = usersMap.get(String(r.userId)) || resolveUser(users, { userId: r.userId, userName: r.requestedBy });
    return {
      ...r,
      userRollNo: validStr(r.userRollNo) || (u && validStr(u.rollNo)) || 'N/A',
      userDepartment: validStr(r.userDepartment) || validStr(r.department) || (u && validStr(u.department)) || 'N/A',
      userRole: (u && u.role) || r.userRole || 'student'
    };
  });
  if (userId) requests = requests.filter(r => r.userId == userId);
  if (status && status !== 'all') requests = requests.filter(r => r.status === status);
  res.json({ success: true, data: requests });
});

function approveAndBorrowRequestInMemory({ reqItem, users, books, settings, borrowings, deptVisits, alerts }) {
  const user = resolveUser(users, { userId: reqItem.userId, userName: reqItem.requestedBy });
  if (!user) {
    return { ok: false, status: 404, message: `Member account not found for "${reqItem.requestedBy || 'Unknown'}"` };
  }

  let book = books.find(b => b.title && b.title.toLowerCase() === reqItem.title.toLowerCase());
  if (!book) {
    const newBookId = Math.max(...books.map(b => (typeof b.id === 'number' ? b.id : 0)), 0) + 1;
    book = {
      id: newBookId,
      title: reqItem.title,
      author: reqItem.author || 'Requested Title',
      isbn: `978-${Math.floor(100 + Math.random() * 899)}-${Math.floor(10000 + Math.random() * 89999)}`,
      category: 'Academic',
      department: reqItem.department || user.department || 'General',
      copies: 1,
      available: 1,
      location: 'Desk Hold',
      description: reqItem.reason || 'Approved member book request',
      type: 'physical',
      image: null,
      pdf: null,
      date: new Date().toISOString().split('T')[0],
      rating: '4.5',
      ratingsCount: 1
    };
    books.push(book);
  }

  const issueRes = issueBookInMemory({
    book,
    user,
    settings,
    books,
    borrowings,
    deptVisits,
    alerts,
    approvedFrom: 'request',
    alertTitle: 'Requested Book Approved & Borrowed'
  });

  if (!issueRes.ok) {
    return issueRes;
  }

  reqItem.status = 'approved';
  reqItem.reviewedAt = new Date().toISOString();
  reqItem.borrowingId = issueRes.borrowing.id;
  reqItem.borrowerName = issueRes.borrowing.borrowerName;
  reqItem.userRollNo = issueRes.borrowing.borrowerRollNo;
  reqItem.userDepartment = issueRes.borrowing.borrowerDepartment;
  reqItem.dueDate = issueRes.borrowing.dueDate;

  return { ok: true, borrowing: issueRes.borrowing };
}

// PUT /api/ebooks/requests/approve-all (Bulk Approve & Auto-Borrow All Pending Requests)
router.put('/requests/approve-all', (req, res) => {
  const { role, ids } = req.body || {};
  const requests = db.getBookRequests();
  const users = db.getUsers();
  const books = db.getBooks();
  const settings = db.getSettings();
  const borrowings = db.getBorrowings();
  const deptVisits = db.getDepartmentVisits();
  const alerts = db.getAlerts();

  const targets = requests.filter(r => {
    if (r.status !== 'pending') return false;
    if (Array.isArray(ids) && ids.length > 0 && !ids.some(id => String(id) === String(r.id))) return false;
    if (role && role !== 'all' && r.userRole !== role) return false;
    return true;
  });

  if (targets.length === 0) {
    return res.json({
      success: true,
      approvedCount: 0,
      skippedCount: 0,
      borrowings: [],
      skipped: [],
      message: 'No pending book requests to approve.'
    });
  }

  const issuedList = [];
  const skippedList = [];

  targets.forEach(reqItem => {
    const result = approveAndBorrowRequestInMemory({
      reqItem,
      users,
      books,
      settings,
      borrowings,
      deptVisits,
      alerts
    });
    if (result.ok) {
      issuedList.push(result.borrowing);
    } else {
      skippedList.push({
        id: reqItem.id,
        title: reqItem.title,
        requestedBy: reqItem.requestedBy,
        reason: result.message
      });
    }
  });

  if (issuedList.length > 0) {
    db.saveBooks(books);
    db.saveBorrowings(borrowings);
    db.saveBookRequests(requests);
    db.saveDepartmentVisits(deptVisits);
    db.saveAlerts(alerts);
  }

  const msg = issuedList.length > 0
    ? `Approved & borrowed ${issuedList.length} book request(s)${skippedList.length ? ` (${skippedList.length} skipped)` : ''}!`
    : `Could not approve book requests: ${skippedList[0]?.reason || 'Check availability or borrowing limits'}`;

  res.json({
    success: issuedList.length > 0,
    approvedCount: issuedList.length,
    skippedCount: skippedList.length,
    borrowings: issuedList,
    skipped: skippedList,
    message: msg
  });
});

// PUT /api/ebooks/requests/:id/:action (approve / reject)
router.put('/requests/:id/:action', (req, res) => {
  const requests = db.getBookRequests();
  const index = requests.findIndex(r => r.id == req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Request not found' });

  const reqItem = requests[index];
  const action = req.params.action === 'approve' ? 'approved' : 'rejected';

  if (reqItem.status === 'approved' && action === 'approved') {
    return res.status(400).json({ success: false, message: 'Book request is already approved and borrowed' });
  }

  let issuedBorrowing = null;
  if (action === 'approved') {
    const users = db.getUsers();
    const books = db.getBooks();
    const settings = db.getSettings();
    const borrowings = db.getBorrowings();
    const deptVisits = db.getDepartmentVisits();
    const alerts = db.getAlerts();

    const result = approveAndBorrowRequestInMemory({
      reqItem,
      users,
      books,
      settings,
      borrowings,
      deptVisits,
      alerts
    });

    if (!result.ok) {
      return res.status(result.status || 400).json({ success: false, message: result.message });
    }

    issuedBorrowing = result.borrowing;
    db.saveBooks(books);
    db.saveBorrowings(borrowings);
    db.saveDepartmentVisits(deptVisits);
    db.saveAlerts(alerts);
  } else {
    reqItem.status = 'rejected';
    reqItem.reviewedAt = new Date().toISOString();
  }

  db.saveBookRequests(requests);

  res.json({
    success: true,
    message: issuedBorrowing
      ? `Approved & borrowed "${reqItem.title}" to ${issuedBorrowing.borrowerName} (${issuedBorrowing.borrowerRollNo})!`
      : `Book request ${action}`,
    data: reqItem,
    borrowing: issuedBorrowing
  });
});

module.exports = router;
