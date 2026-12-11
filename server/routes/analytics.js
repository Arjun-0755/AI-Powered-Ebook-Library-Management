const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/analytics/summary (and /overview alias)
router.get(['/summary', '/overview'], (req, res) => {
  const books = db.getBooks();
  const users = db.getUsers();
  const borrowings = db.getBorrowings();
  const fines = db.getFines();
  const alerts = db.getAlerts();
  const receipts = db.getReceipts();
  const newspapers = db.getNewspapers();
  const reservations = db.getReservations();
  const bookRequests = db.getBookRequests();
  const settings = db.getSettings();

  const totalBooks = books.length;
  const ebooksCount = books.filter(b => b.type === 'ebook' || !!b.pdf).length;
  const physicalBooksCount = books.filter(b => b.type === 'physical' && !b.pdf).length;
  const availableCopies = books.reduce((s, b) => s + (b.available || 0), 0);
  const totalCopies = books.reduce((s, b) => s + (b.copies || 0), 0);

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === 'active').length;
  const studentsCount = users.filter(u => u.role === 'student').length;
  const facultyCount = users.filter(u => u.role === 'faculty').length;
  const adminsCount = users.filter(u => u.role === 'admin').length;
  const departmentsCount = new Set(
    users.map(u => u.department).filter(d => d && d !== 'Administration')
  ).size;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();
  const daysThreshold = settings.daysBeforeDue || 3;

  const overdueBorrowings = borrowings.filter(b => {
    if (b.status === 'overdue') return true;
    if (b.status === 'borrowed' && b.dueDate) {
      const dueStr = String(b.dueDate).split('T')[0];
      return dueStr < todayStr;
    }
    return false;
  });
  const onTimeBorrowed = borrowings.filter(b => {
    if (b.status !== 'borrowed') return false;
    if (!b.dueDate) return true;
    return String(b.dueDate).split('T')[0] >= todayStr;
  });
  const activeBorrowings = borrowings.filter(b => b.status === 'borrowed' || b.status === 'overdue');
  const returnedBorrowings = borrowings.filter(b => b.status === 'returned' || b.status === 'returned_late');

  const totalFines = fines.reduce((s, f) => s + (f.amount || 0), 0);
  const paidFinesList = fines.filter(f => f.status === 'paid');
  const pendingFinesList = fines.filter(f => f.status === 'pending');
  const paidFines = paidFinesList.reduce((s, f) => s + (f.amount || 0), 0);
  const pendingFines = pendingFinesList.reduce((s, f) => s + (f.amount || 0), 0);

  const unreadAlerts = alerts.filter(a => !a.read).length;

  const dueSoonCount = onTimeBorrowed.filter(b => {
    if (!b.dueDate) return false;
    const dueMs = new Date(`${String(b.dueDate).split('T')[0]}T00:00:00Z`).getTime();
    const diff = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= daysThreshold;
  }).length;

  const activeReservationsCount = reservations.filter(r => r.status === 'reserved').length;
  const pendingBookRequestsCount = bookRequests.filter(r => r.status === 'pending').length;

  res.json({
    success: true,
    data: {
      totalBooks,
      physicalBooksCount,
      ebooksCount,
      availableCopies,
      totalCopies,
      totalUsers,
      activeUsers,
      studentsCount,
      facultyCount,
      adminsCount,
      departmentsCount,
      totalBorrowings: borrowings.length,
      onTimeBorrowedCount: onTimeBorrowed.length,
      activeBorrowingsCount: activeBorrowings.length,
      overdueCount: overdueBorrowings.length,
      returnedCount: returnedBorrowings.length,
      dueSoonCount,
      totalFines,
      paidFines,
      pendingFines,
      pendingFinesCount: pendingFinesList.length,
      paidFinesCount: paidFinesList.length,
      totalFinesCount: fines.length,
      receiptsCount: receipts.length,
      newspapersCount: newspapers.length,
      activeReservationsCount,
      pendingBookRequestsCount,
      totalAlerts: alerts.length,
      unreadAlerts,
      returnRate: borrowings.length > 0 ? ((returnedBorrowings.length / borrowings.length) * 100).toFixed(1) : 0,
      avgBorrowDays: settings.borrowPeriod || 14
    }
  });
});

// GET /api/analytics/charts
router.get('/charts', (req, res) => {
  const books = db.getBooks();
  const users = db.getUsers();
  const borrowings = db.getBorrowings();
  const fines = db.getFines();
  const deptVisits = db.getDepartmentVisits();

  // 1. Books by category
  const catCount = {};
  books.forEach(b => {
    const c = b.category || 'General';
    catCount[c] = (catCount[c] || 0) + 1;
  });
  const sortedCats = Object.entries(catCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const categoryChart = {
    labels: sortedCats.map(c => c[0]),
    data: sortedCats.map(c => c[1])
  };

  // 2. Users by role
  const roleChart = {
    labels: ['Students', 'Faculty', 'Admins'],
    data: [
      users.filter(u => u.role === 'student').length,
      users.filter(u => u.role === 'faculty').length,
      users.filter(u => u.role === 'admin').length
    ]
  };

  // 3. Users by department
  const deptCount = {};
  users.forEach(u => {
    const d = u.department || 'Other';
    deptCount[d] = (deptCount[d] || 0) + 1;
  });
  const sortedDepts = Object.entries(deptCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const departmentChart = {
    labels: sortedDepts.map(d => d[0]),
    data: sortedDepts.map(d => d[1])
  };

  // 4. Borrowing status
  const borrowingChart = {
    labels: ['Borrowed (Active)', 'Overdue', 'Returned'],
    data: [
      borrowings.filter(b => b.status === 'borrowed').length,
      borrowings.filter(b => b.status === 'overdue').length,
      borrowings.filter(b => b.status === 'returned' || b.status === 'returned_late').length
    ]
  };

  // 5. Fine status
  const fineChart = {
    labels: ['Pending Fines', 'Paid Fines'],
    data: [
      fines.filter(f => f.status === 'pending').reduce((s, f) => s + f.amount, 0),
      fines.filter(f => f.status === 'paid').reduce((s, f) => s + f.amount, 0)
    ]
  };

  // 6. Monthly borrowings (Jan - Dec) - exact counts
  const monthlyData = new Array(12).fill(0);
  borrowings.forEach(b => {
    if (b.borrowDate) {
      const m = new Date(b.borrowDate).getMonth();
      if (m >= 0 && m < 12) monthlyData[m]++;
    }
  });
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyChart = {
    labels: months,
    data: monthlyData
  };

  // 7. Last 30 days histogram - exact counts
  const today = new Date();
  const last30Days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toISOString().split('T')[0];
    const count = borrowings.filter(b => b.borrowDate === dateStr).length;
    last30Days.push({
      date: dateStr,
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      shortDate: `${d.getDate()}/${d.getMonth() + 1}`,
      count
    });
  }

  // 8. Department visits
  const visitStats = Object.entries(deptVisits).map(([dept, visits]) => ({
    department: dept,
    visits: visits
  })).sort((a, b) => b.visits - a.visits);

  res.json({
    success: true,
    data: {
      categoryChart,
      roleChart,
      departmentChart,
      borrowingChart,
      fineChart,
      monthlyChart,
      last30Days,
      visitStats
    }
  });
});

module.exports = router;
