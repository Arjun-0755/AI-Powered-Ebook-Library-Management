const db = require('../db');

function validStr(val) {
  return (val && val !== 'N/A' && String(val).trim() !== '') ? val : null;
}

function resolveUser(users, { userId, userPhone, userName }) {
  if (userId !== undefined && userId !== null) {
    const byId = users.find(u => String(u.id) === String(userId));
    if (byId) return byId;
  }
  if (userPhone) {
    const byPhone = users.find(u => u.phone && u.phone === userPhone);
    if (byPhone) return byPhone;
  }
  if (userName) {
    const target = userName.trim().toLowerCase();
    const byName = users.find(u => `${u.firstName || ''} ${u.lastName || ''}`.trim().toLowerCase() === target);
    if (byName) return byName;
  }
  return null;
}

/**
 * Issues a book to a user using pre-loaded collections (so bulk operations save once cleanly).
 * Mutates `books`, `borrowings`, `deptVisits`, and `alerts` arrays/objects on success.
 */
function issueBookInMemory({ book, user, settings, books, borrowings, deptVisits, alerts, customDueDate, approvedFrom, alertTitle }) {
  if (!book) return { ok: false, status: 404, message: 'Book not found' };
  if (!user) return { ok: false, status: 404, message: 'Member account not found' };
  if (user.status !== 'active') return { ok: false, status: 400, message: `Member ${user.firstName} ${user.lastName} is inactive` };
  if ((book.available || 0) <= 0) return { ok: false, status: 400, message: `No copies of "${book.title}" are currently available` };

  const activeCount = borrowings.filter(b => b.userId == user.id && (b.status === 'borrowed' || b.status === 'overdue')).length;
  const maxBooks = settings.maxBooks || 5;
  if (activeCount >= maxBooks) {
    return {
      ok: false,
      status: 400,
      message: `${user.firstName} ${user.lastName} already has ${activeCount}/${maxBooks} active borrowed books`
    };
  }

  const borrowDate = new Date();
  const dueDate = customDueDate
    ? new Date(customDueDate)
    : new Date(borrowDate.getTime() + (settings.borrowPeriod || 14) * 24 * 60 * 60 * 1000);

  book.available = Math.max(0, (book.available || 0) - 1);

  const newId = Math.max(...borrowings.map(b => (typeof b.id === 'number' ? b.id : 0)), 0) + 1;
  const borrowerName = `${user.firstName} ${user.lastName}`.trim();
  const borrowDateStr = borrowDate.toISOString().split('T')[0];
  const dueDateStr = dueDate.toISOString().split('T')[0];

  const newBorrowing = {
    id: newId,
    bookId: book.id,
    userId: user.id,
    bookTitle: book.title,
    borrowerName,
    borrowerPhone: user.phone || 'N/A',
    borrowerRollNo: validStr(user.rollNo) || 'N/A',
    borrowerDepartment: validStr(user.department) || 'N/A',
    borrowerRole: user.role || 'student',
    borrowDate: borrowDateStr,
    dueDate: dueDateStr,
    returnDate: null,
    status: 'borrowed',
    renewed: 0
  };
  if (approvedFrom) {
    newBorrowing.approvedFrom = approvedFrom;
  }

  borrowings.unshift(newBorrowing);

  if (user.department && deptVisits) {
    deptVisits[user.department] = (deptVisits[user.department] || 0) + 1;
  }

  if (alerts) {
    alerts.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      type: 'reminder',
      title: alertTitle || 'Book Issued Successfully',
      message: `"${book.title}" issued to ${borrowerName} (${newBorrowing.borrowerRollNo}, ${newBorrowing.borrowerDepartment}). Due date: ${dueDateStr}.`,
      userId: user.id,
      userName: borrowerName,
      userPhone: user.phone,
      date: borrowDateStr,
      read: false,
      priority: 'medium'
    });
  }

  return { ok: true, borrowing: newBorrowing };
}

module.exports = {
  validStr,
  resolveUser,
  issueBookInMemory
};
