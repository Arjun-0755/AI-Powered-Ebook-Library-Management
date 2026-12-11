const express = require('express');
const router = express.Router();
const db = require('../db');
const { validStr, resolveUser, issueBookInMemory } = require('../helpers/circulation');

// GET /api/borrowings
router.get('/', (req, res) => {
  const users = db.getUsers();
  const usersMap = new Map(users.map(u => [String(u.id), u]));
  let borrowings = db.getBorrowings().map(b => {
    const u = usersMap.get(String(b.userId)) || resolveUser(users, { userId: b.userId, userPhone: b.borrowerPhone, userName: b.borrowerName });
    return {
      ...b,
      borrowerRollNo: validStr(b.borrowerRollNo) || (u && validStr(u.rollNo)) || 'N/A',
      borrowerDepartment: validStr(b.borrowerDepartment) || (u && validStr(u.department)) || 'N/A'
    };
  });
  const { status, search, userId, page = 1, limit = 25 } = req.query;

  // Filter by userId
  if (userId) {
    borrowings = borrowings.filter(b => b.userId == userId);
  }

  // Filter by status
  if (status && status !== 'all') {
    borrowings = borrowings.filter(b => b.status === status);
  }

  // Search
  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    borrowings = borrowings.filter(b =>
      (b.bookTitle && b.bookTitle.toLowerCase().includes(q)) ||
      (b.borrowerName && b.borrowerName.toLowerCase().includes(q)) ||
      (b.borrowerPhone && b.borrowerPhone.toLowerCase().includes(q)) ||
      (b.borrowerRollNo && b.borrowerRollNo.toLowerCase().includes(q)) ||
      (b.borrowerDepartment && b.borrowerDepartment.toLowerCase().includes(q))
    );
  }

  // Sort descending by id or borrowDate
  borrowings.sort((a, b) => b.id - a.id);

  const total = borrowings.length;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 25;
  const startIndex = (pageNum - 1) * limitNum;
  const paginated = borrowings.slice(startIndex, startIndex + limitNum);

  res.json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    limit: limitNum,
    data: paginated
  });
});

// POST /api/borrowings/issue
router.post('/issue', (req, res) => {
  const { bookId, userId, customDueDate } = req.body;

  if (!bookId || !userId) {
    return res.status(400).json({ success: false, message: 'Book ID and User ID are required' });
  }

  const books = db.getBooks();
  const users = db.getUsers();
  const settings = db.getSettings();
  const borrowings = db.getBorrowings();
  const deptVisits = db.getDepartmentVisits();
  const alerts = db.getAlerts();

  const book = books.find(b => b.id == bookId);
  const user = users.find(u => u.id == userId);

  const result = issueBookInMemory({
    book,
    user,
    settings,
    books,
    borrowings,
    deptVisits,
    alerts,
    customDueDate
  });
  if (!result.ok) {
    return res.status(result.status || 400).json({ success: false, message: result.message });
  }

  db.saveBooks(books);
  db.saveBorrowings(borrowings);
  db.saveDepartmentVisits(deptVisits);
  db.saveAlerts(alerts);

  res.status(201).json({
    success: true,
    message: 'Book issued successfully',
    data: result.borrowing
  });
});

// POST /api/borrowings/return/:id
router.post('/return/:id', (req, res) => {
  const borrowings = db.getBorrowings();
  const index = borrowings.findIndex(b => b.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Borrowing record not found' });
  }

  const borrowing = borrowings[index];
  if (borrowing.status === 'returned' || borrowing.status === 'returned_late') {
    return res.status(400).json({ success: false, message: 'Book is already returned' });
  }

  // If a non-admin member triggers return, ensure they own the borrowing
  if (req.session && req.session.userRole && req.session.userRole !== 'admin' && req.session.userId != borrowing.userId) {
    return res.status(403).json({ success: false, message: 'You can only return your own borrowed books' });
  }

  const today = new Date();
  const dueDate = new Date(borrowing.dueDate);
  borrowing.returnDate = today.toISOString().split('T')[0];

  // Increase book availability
  const books = db.getBooks();
  const book = books.find(b => b.id == borrowing.bookId);
  if (book) {
    book.available = Math.min(book.copies, book.available + 1);
    db.saveBooks(books);
  }

  let fineAmount = 0;
  const settings = db.getSettings();
  const finePerDay = settings.finePerDay || 10;
  const gracePeriod = settings.gracePeriod || 0;

  if (today > dueDate) {
    const diffDays = Math.ceil((today - dueDate) / (1000 * 60 * 60 * 24));
    const billableDays = Math.max(0, diffDays - gracePeriod);
    if (billableDays > 0) {
      fineAmount = billableDays * finePerDay;
      borrowing.status = 'returned_late';

      // Automatically create fine record
      const users = db.getUsers();
      const fineUser = resolveUser(users, {
        userId: borrowing.userId,
        userPhone: borrowing.borrowerPhone,
        userName: borrowing.borrowerName
      });
      const fines = db.getFines();
      const newFineId = Math.max(...fines.map(f => typeof f.id === 'number' ? f.id : 0), 0) + 1;
      fines.unshift({
        id: newFineId,
        userId: borrowing.userId,
        bookId: borrowing.bookId,
        borrowingId: borrowing.id,
        userName: borrowing.borrowerName,
        userPhone: borrowing.borrowerPhone,
        userRollNo: validStr(borrowing.borrowerRollNo) || (fineUser && validStr(fineUser.rollNo)) || 'N/A',
        userDepartment: validStr(borrowing.borrowerDepartment) || (fineUser && validStr(fineUser.department)) || 'N/A',
        bookTitle: borrowing.bookTitle,
        amount: fineAmount,
        reason: `Overdue late return: ${diffDays} day(s) past due date (${borrowing.dueDate})`,
        status: 'pending',
        date: borrowing.returnDate
      });
      db.saveFines(fines);

      // Create fine alert
      const alerts = db.getAlerts();
      alerts.unshift({
        id: Date.now(),
        type: 'fine',
        title: 'Overdue Fine Incurred',
        message: `Fine of ₹${fineAmount} generated for late return of "${borrowing.bookTitle}" (${diffDays} days late).`,
        userId: borrowing.userId,
        userName: borrowing.borrowerName,
        userPhone: borrowing.borrowerPhone,
        date: borrowing.returnDate,
        read: false,
        priority: 'high'
      });
      db.saveAlerts(alerts);
    } else {
      borrowing.status = 'returned';
    }
  } else {
    borrowing.status = 'returned';
  }

  if (borrowing.status === 'returned') {
    const alerts = db.getAlerts();
    alerts.unshift({
      id: Date.now(),
      type: 'reminder',
      title: 'Book Returned Successfully',
      message: `"${borrowing.bookTitle}" was returned by ${borrowing.borrowerName} (${borrowing.borrowerRollNo || 'N/A'}) on ${borrowing.returnDate}.`,
      userId: borrowing.userId,
      userName: borrowing.borrowerName,
      userPhone: borrowing.borrowerPhone,
      date: borrowing.returnDate,
      read: false,
      priority: 'low'
    });
    db.saveAlerts(alerts);
  }

  // Mark linked reservation / book request with returnedAt if applicable
  const reservations = db.getReservations();
  let resChanged = false;
  reservations.forEach(r => {
    if (r.borrowingId && String(r.borrowingId) === String(borrowing.id)) {
      r.returnedAt = borrowing.returnDate;
      resChanged = true;
    }
  });
  if (resChanged) db.saveReservations(reservations);

  const requests = db.getBookRequests();
  let reqChanged = false;
  requests.forEach(q => {
    if (q.borrowingId && String(q.borrowingId) === String(borrowing.id)) {
      q.returnedAt = borrowing.returnDate;
      reqChanged = true;
    }
  });
  if (reqChanged) db.saveBookRequests(requests);

  borrowings[index] = borrowing;
  db.saveBorrowings(borrowings);

  res.json({
    success: true,
    message: fineAmount > 0 
      ? `Book returned with late fee of ₹${fineAmount}` 
      : 'Book returned on time successfully',
    data: borrowing,
    fineAmount
  });
});

// POST /api/borrowings/renew/:id
router.post('/renew/:id', (req, res) => {
  const borrowings = db.getBorrowings();
  const index = borrowings.findIndex(b => b.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Borrowing record not found' });
  }

  const borrowing = borrowings[index];
  if (borrowing.status !== 'borrowed' && borrowing.status !== 'overdue') {
    return res.status(400).json({ success: false, message: 'Only active unreturned books can be renewed' });
  }

  // If a non-admin member triggers renewal, ensure they own the borrowing
  if (req.session && req.session.userRole && req.session.userRole !== 'admin' && req.session.userId != borrowing.userId) {
    return res.status(403).json({ success: false, message: 'You can only renew your own issued books' });
  }

  const settings = db.getSettings();
  const maxRenewals = settings.maxRenewals || 2;
  const currentRenewals = borrowing.renewed || 0;

  if (currentRenewals >= maxRenewals) {
    return res.status(400).json({ success: false, message: `Maximum renewal limit (${maxRenewals}) reached for this issue` });
  }

  const nowMs = Date.now();
  const currentDueMs = borrowing.dueDate ? new Date(borrowing.dueDate).getTime() : nowMs;
  const baseMs = Math.max(nowMs, isNaN(currentDueMs) ? nowMs : currentDueMs);
  const borrowPeriod = settings.borrowPeriod || 14;
  const newDue = new Date(baseMs + borrowPeriod * 24 * 60 * 60 * 1000);

  borrowing.dueDate = newDue.toISOString().split('T')[0];
  borrowing.status = 'borrowed';
  borrowing.renewed = currentRenewals + 1;
  borrowing.lastRenewedAt = new Date().toISOString().split('T')[0];

  borrowings[index] = borrowing;
  db.saveBorrowings(borrowings);

  // Add renewal notification
  const alerts = db.getAlerts();
  alerts.unshift({
    id: Date.now(),
    type: 'reminder',
    title: 'Book Renewed',
    message: `"${borrowing.bookTitle}" renewed (${borrowing.renewed}/${maxRenewals}). New due date: ${borrowing.dueDate}`,
    userId: borrowing.userId,
    userName: borrowing.borrowerName,
    userPhone: borrowing.borrowerPhone,
    date: new Date().toISOString().split('T')[0],
    read: false,
    priority: 'low'
  });
  db.saveAlerts(alerts);

  res.json({
    success: true,
    message: `Book renewed successfully (${borrowing.renewed}/${maxRenewals}). New due date: ${borrowing.dueDate}`,
    data: borrowing
  });
});

// GET /api/borrowings/reservations
router.get('/reservations', (req, res) => {
  const { userId, status } = req.query;
  const users = db.getUsers();
  const usersMap = new Map(users.map(u => [String(u.id), u]));
  let reservations = db.getReservations().map(r => {
    const u = usersMap.get(String(r.userId)) || resolveUser(users, { userId: r.userId, userName: r.userName });
    return {
      ...r,
      userRollNo: validStr(r.userRollNo) || (u && validStr(u.rollNo)) || 'N/A',
      userDepartment: validStr(r.userDepartment) || (u && validStr(u.department)) || 'N/A',
      userRole: r.userRole || (u ? u.role : 'student')
    };
  });
  if (userId) reservations = reservations.filter(r => r.userId == userId);
  if (status && status !== 'all') reservations = reservations.filter(r => r.status === status);
  res.json({ success: true, count: reservations.length, data: reservations });
});

// POST /api/borrowings/reserve
router.post('/reserve', (req, res) => {
  const { bookId, userId, notes } = req.body;
  if (!bookId || !userId) {
    return res.status(400).json({ success: false, message: 'Book ID and User ID are required' });
  }

  const book = db.getBooks().find(b => b.id == bookId);
  const user = db.getUsers().find(u => u.id == userId);
  if (!book) return res.status(404).json({ success: false, message: 'Book not found' });
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const reservations = db.getReservations();
  const alreadyReserved = reservations.some(r => r.bookId == book.id && r.userId == user.id && r.status === 'reserved');
  if (alreadyReserved) {
    return res.status(400).json({ success: false, message: 'You already have an active reservation for this book' });
  }

  const pickupDeadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const newRes = {
    id: Date.now(),
    bookId: book.id,
    bookTitle: book.title,
    bookLocation: book.location || 'Main Stack',
    userId: user.id,
    userName: `${user.firstName} ${user.lastName}`,
    userRollNo: user.rollNo,
    userDepartment: user.department || 'General',
    userRole: user.role,
    reservedAt: new Date().toISOString().split('T')[0],
    pickupDeadline,
    status: 'reserved',
    notes: notes || 'Hold requested via Member Portal'
  };

  reservations.unshift(newRes);
  db.saveReservations(reservations);

  const alerts = db.getAlerts();
  alerts.unshift({
    id: Date.now() + 1,
    type: 'reminder',
    title: 'New Book Reservation',
    message: `${newRes.userName} (${newRes.userRollNo}, ${newRes.userRole.toUpperCase()}) reserved "${book.title}" for pickup at ${newRes.bookLocation} by ${pickupDeadline}.`,
    userId: user.id,
    userName: newRes.userName,
    userPhone: user.phone,
    date: new Date().toISOString().split('T')[0],
    read: false,
    priority: 'medium'
  });
  db.saveAlerts(alerts);

  res.status(201).json({
    success: true,
    message: `Reserved "${book.title}"! Pick up at ${newRes.bookLocation} by ${pickupDeadline}.`,
    data: newRes
  });
});

// DELETE /api/borrowings/reservations/:id
router.delete('/reservations/:id', (req, res) => {
  const reservations = db.getReservations();
  const idx = reservations.findIndex(r => r.id == req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Reservation not found' });
  reservations.splice(idx, 1);
  db.saveReservations(reservations);
  res.json({ success: true, message: 'Reservation cancelled' });
});

// PUT /api/borrowings/reservations/fulfill-all (Bulk Approve & Auto-Borrow All Active Holds)
router.put('/reservations/fulfill-all', (req, res) => {
  const { role, ids } = req.body || {};
  const reservations = db.getReservations();
  const books = db.getBooks();
  const users = db.getUsers();
  const settings = db.getSettings();
  const borrowings = db.getBorrowings();
  const deptVisits = db.getDepartmentVisits();
  const alerts = db.getAlerts();

  const targets = reservations.filter(r => {
    if (r.status !== 'reserved') return false;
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
      message: 'No pending reservations to approve.'
    });
  }

  const issuedList = [];
  const skippedList = [];
  const todayStr = new Date().toISOString().split('T')[0];

  targets.forEach(r => {
    const book = books.find(b => b.id == r.bookId);
    const user = resolveUser(users, { userId: r.userId, userName: r.userName });
    const issueRes = issueBookInMemory({
      book,
      user,
      settings,
      books,
      borrowings,
      deptVisits,
      alerts,
      approvedFrom: 'reservation',
      alertTitle: 'Reserved Book Approved & Borrowed'
    });

    if (issueRes.ok) {
      r.status = 'fulfilled';
      r.fulfilledAt = todayStr;
      r.borrowingId = issueRes.borrowing.id;
      r.borrowerName = issueRes.borrowing.borrowerName;
      r.userDepartment = issueRes.borrowing.borrowerDepartment;
      issuedList.push(issueRes.borrowing);
    } else {
      skippedList.push({
        id: r.id,
        bookTitle: r.bookTitle,
        userName: r.userName,
        reason: issueRes.message
      });
    }
  });

  if (issuedList.length > 0) {
    db.saveBooks(books);
    db.saveBorrowings(borrowings);
    db.saveReservations(reservations);
    db.saveDepartmentVisits(deptVisits);
    db.saveAlerts(alerts);
  }

  const msg = issuedList.length > 0
    ? `Approved & borrowed ${issuedList.length} reservation(s)${skippedList.length ? ` (${skippedList.length} skipped)` : ''}!`
    : `Could not approve reservations: ${skippedList[0]?.reason || 'Check book availability or user limits'}`;

  res.json({
    success: issuedList.length > 0,
    approvedCount: issuedList.length,
    skippedCount: skippedList.length,
    borrowings: issuedList,
    skipped: skippedList,
    message: msg
  });
});

// PUT /api/borrowings/reservations/:id/fulfill
router.put('/reservations/:id/fulfill', (req, res) => {
  const reservations = db.getReservations();
  const r = reservations.find(x => x.id == req.params.id);
  if (!r) return res.status(404).json({ success: false, message: 'Reservation not found' });
  if (r.status === 'fulfilled') {
    return res.status(400).json({ success: false, message: 'Reservation already fulfilled' });
  }

  const issueNow = !req.body || req.body.issueNow !== false;
  let issuedBorrowing = null;

  if (issueNow) {
    const books = db.getBooks();
    const users = db.getUsers();
    const settings = db.getSettings();
    const borrowings = db.getBorrowings();
    const deptVisits = db.getDepartmentVisits();
    const alerts = db.getAlerts();

    const book = books.find(b => b.id == r.bookId);
    const user = resolveUser(users, { userId: r.userId, userName: r.userName });

    const issueRes = issueBookInMemory({
      book,
      user,
      settings,
      books,
      borrowings,
      deptVisits,
      alerts,
      approvedFrom: 'reservation',
      alertTitle: 'Reserved Book Approved & Borrowed'
    });

    if (!issueRes.ok) {
      return res.status(issueRes.status || 400).json({ success: false, message: issueRes.message });
    }

    issuedBorrowing = issueRes.borrowing;
    db.saveBooks(books);
    db.saveBorrowings(borrowings);
    db.saveDepartmentVisits(deptVisits);
    db.saveAlerts(alerts);

    r.borrowingId = issuedBorrowing.id;
    r.borrowerName = issuedBorrowing.borrowerName;
    r.userDepartment = issuedBorrowing.borrowerDepartment;
  }

  r.status = 'fulfilled';
  r.fulfilledAt = new Date().toISOString().split('T')[0];
  db.saveReservations(reservations);

  res.json({
    success: true,
    message: issuedBorrowing
      ? `Approved & borrowed "${r.bookTitle}" to ${issuedBorrowing.borrowerName} (${issuedBorrowing.borrowerRollNo})!`
      : 'Reservation marked as fulfilled',
    data: r,
    borrowing: issuedBorrowing
  });
});

// GET /api/borrowings/member-summary/:userId
router.get('/member-summary/:userId', (req, res) => {
  const uid = req.params.userId;
  const users = db.getUsers();
  const userObj = users.find(u => String(u.id) === String(uid));

  const borrowings = db.getBorrowings().filter(b => b.userId == uid).map(b => ({
    ...b,
    borrowerRollNo: validStr(b.borrowerRollNo) || (userObj && validStr(userObj.rollNo)) || 'N/A',
    borrowerDepartment: validStr(b.borrowerDepartment) || (userObj && validStr(userObj.department)) || 'N/A'
  }));
  const fines = db.getFines().filter(f => f.userId == uid).map(f => ({
    ...f,
    userRollNo: validStr(f.userRollNo) || (userObj && validStr(userObj.rollNo)) || 'N/A',
    userDepartment: validStr(f.userDepartment) || (userObj && validStr(userObj.department)) || 'N/A'
  }));
  const receipts = db.getReceipts().filter(r => r.userId == uid);
  const allReservations = db.getReservations().filter(r => r.userId == uid);
  const reservations = allReservations.filter(r => r.status === 'reserved');
  const bookRequests = db.getBookRequests().filter(r => r.userId == uid);
  const bookmarks = db.getBookmarks().filter(bm => bm.userId == uid);
  const alerts = db.getAlerts().filter(a => a.userId == uid);

  const activeBorrowings = borrowings.filter(b => b.status === 'borrowed' || b.status === 'overdue');
  const overdueBorrowings = borrowings.filter(b => b.status === 'overdue');
  const pendingFines = fines.filter(f => f.status === 'pending');
  const pendingFinesTotal = pendingFines.reduce((s, f) => s + (f.amount || 0), 0);

  res.json({
    success: true,
    data: {
      activeCount: activeBorrowings.length,
      overdueCount: overdueBorrowings.length,
      returnedCount: borrowings.filter(b => b.status === 'returned' || b.status === 'returned_late').length,
      totalBorrowings: borrowings.length,
      pendingFinesTotal,
      pendingFinesCount: pendingFines.length,
      receiptsCount: receipts.length,
      reservationsCount: reservations.length,
      bookmarksCount: bookmarks.length,
      unreadAlertsCount: alerts.filter(a => !a.read).length,
      activeBorrowings,
      pendingFines,
      reservations,
      allReservations: allReservations.slice(0, 10),
      bookRequests: bookRequests.slice(0, 10),
      recentAlerts: alerts.slice(0, 6)
    }
  });
});

module.exports = router;
