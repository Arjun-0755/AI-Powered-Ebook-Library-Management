const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');

// Multer storage for book uploads (covers and PDFs)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let dest = 'uploads/';
    if (file.fieldname === 'image' || file.mimetype.startsWith('image/')) {
      dest = 'uploads/images/';
    } else if (file.fieldname === 'pdf' || file.mimetype === 'application/pdf') {
      dest = 'uploads/pdfs/';
    }
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${base}_${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// GET /api/books
router.get('/', (req, res) => {
  let books = db.getBooks();
  const { search, category, department, type, availableOnly, page = 1, limit = 20, sortBy = 'id', sortOrder = 'asc' } = req.query;

  // Filter by search query
  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    books = books.filter(b => 
      (b.title && b.title.toLowerCase().includes(q)) ||
      (b.author && b.author.toLowerCase().includes(q)) ||
      (b.isbn && b.isbn.toLowerCase().includes(q)) ||
      (b.category && b.category.toLowerCase().includes(q)) ||
      (b.department && b.department.toLowerCase().includes(q))
    );
  }

  // Filter by category
  if (category && category !== 'all') {
    books = books.filter(b => b.category && b.category.toLowerCase() === category.toLowerCase());
  }

  // Filter by department
  if (department && department !== 'all') {
    books = books.filter(b => b.department && b.department.toLowerCase().includes(department.toLowerCase()));
  }

  // Filter by type
  if (type && type !== 'all') {
    books = books.filter(b => b.type === type);
  }

  // Filter by availability
  if (availableOnly === 'true') {
    books = books.filter(b => b.available > 0);
  }

  // Sorting
  books.sort((a, b) => {
    let fieldA = a[sortBy];
    let fieldB = b[sortBy];
    if (typeof fieldA === 'string') fieldA = fieldA.toLowerCase();
    if (typeof fieldB === 'string') fieldB = fieldB.toLowerCase();
    if (fieldA < fieldB) return sortOrder === 'desc' ? 1 : -1;
    if (fieldA > fieldB) return sortOrder === 'desc' ? -1 : 1;
    return 0;
  });

  const total = books.length;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const startIndex = (pageNum - 1) * limitNum;
  const endIndex = startIndex + limitNum;
  const paginated = books.slice(startIndex, endIndex);

  res.json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    limit: limitNum,
    data: paginated
  });
});

// GET /api/books/bookmarks/list
router.get('/bookmarks/list', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ success: false, message: 'userId required' });
  const bookmarks = db.getBookmarks().filter(bm => bm.userId == userId);
  const books = db.getBooks();
  const enriched = bookmarks.map(bm => {
    const book = books.find(b => b.id == bm.bookId);
    return book ? { ...bm, book } : bm;
  }).filter(x => x.book);
  res.json({ success: true, count: enriched.length, data: enriched });
});

// POST /api/books/bookmarks/toggle
router.post('/bookmarks/toggle', (req, res) => {
  const { userId, bookId } = req.body;
  if (!userId || !bookId) return res.status(400).json({ success: false, message: 'userId and bookId required' });

  const book = db.getBooks().find(b => b.id == bookId);
  if (!book) return res.status(404).json({ success: false, message: 'Book not found' });

  const bookmarks = db.getBookmarks();
  const idx = bookmarks.findIndex(bm => bm.userId == userId && bm.bookId == bookId);
  let bookmarked = false;
  if (idx !== -1) {
    bookmarks.splice(idx, 1);
  } else {
    bookmarks.unshift({
      id: Date.now(),
      userId,
      bookId: book.id,
      bookTitle: book.title,
      savedAt: new Date().toISOString().split('T')[0]
    });
    bookmarked = true;
  }
  db.saveBookmarks(bookmarks);
  res.json({ success: true, bookmarked, message: bookmarked ? `Saved "${book.title}" to Bookmarks` : `Removed "${book.title}" from Bookmarks` });
});

// POST /api/books/:id/rate
router.post('/:id/rate', (req, res) => {
  const { rating } = req.body;
  const val = parseFloat(rating);
  if (isNaN(val) || val < 1 || val > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
  }
  const books = db.getBooks();
  const book = books.find(b => b.id == req.params.id);
  if (!book) return res.status(404).json({ success: false, message: 'Book not found' });

  const prevCount = parseInt(book.ratingsCount) || 1;
  const prevAvg = parseFloat(book.rating) || 4.0;
  const newCount = prevCount + 1;
  const newAvg = ((prevAvg * prevCount + val) / newCount).toFixed(1);
  book.rating = newAvg;
  book.ratingsCount = newCount;
  db.saveBooks(books);

  res.json({ success: true, message: `Rated "${book.title}" ${val}/5`, data: book });
});

// GET /api/books/:id
router.get('/:id', (req, res) => {
  const books = db.getBooks();
  const book = books.find(b => b.id == req.params.id);
  if (!book) {
    return res.status(404).json({ success: false, message: 'Book not found' });
  }

  // Find active borrowings for this book
  const borrowings = db.getBorrowings().filter(b => b.bookId == book.id && (b.status === 'borrowed' || b.status === 'overdue'));

  // Find related books in same category
  const related = books
    .filter(b => b.id !== book.id && b.category === book.category)
    .slice(0, 4);

  res.json({
    success: true,
    data: book,
    activeBorrowings: borrowings,
    related
  });
});

// POST /api/books
router.post('/', upload.fields([{ name: 'image', maxCount: 1 }, { name: 'pdf', maxCount: 1 }]), (req, res) => {
  const { title, author, isbn, category, department, copies = 1, location, description, type = 'physical' } = req.body;

  if (!title || !author) {
    return res.status(400).json({ success: false, message: 'Title and Author are required' });
  }

  const books = db.getBooks();
  const newId = Math.max(...books.map(b => typeof b.id === 'number' ? b.id : 0), 0) + 1;
  const numCopies = parseInt(copies) || 1;

  let imagePath = null;
  let pdfPath = null;

  if (req.files) {
    if (req.files.image && req.files.image[0]) {
      imagePath = `images/${req.files.image[0].filename}`;
    }
    if (req.files.pdf && req.files.pdf[0]) {
      pdfPath = req.files.pdf[0].filename;
    }
  }

  const newBook = {
    id: newId,
    title: title.trim(),
    author: author.trim(),
    isbn: isbn ? isbn.trim() : `978-${Math.floor(100 + Math.random() * 899)}-${Math.floor(10000 + Math.random() * 89999)}`,
    category: category || 'General',
    department: department || 'General',
    copies: numCopies,
    available: numCopies,
    location: location || 'Shelf A1',
    description: description || 'No description provided.',
    type: pdfPath ? 'ebook' : (type || 'physical'),
    image: imagePath,
    pdf: pdfPath,
    date: new Date().toISOString().split('T')[0],
    rating: '4.5',
    ratingsCount: 1
  };

  books.push(newBook);
  db.saveBooks(books);

  // Notify
  const alerts = db.getAlerts();
  alerts.unshift({
    id: Date.now(),
    type: 'reminder',
    title: 'New Book Added to Collection',
    message: `"${newBook.title}" by ${newBook.author} is now available in the ${newBook.department} section.`,
    userId: null,
    date: new Date().toISOString().split('T')[0],
    read: false,
    priority: 'low'
  });
  db.saveAlerts(alerts);

  res.status(201).json({ success: true, message: 'Book created successfully', data: newBook });
});

// PUT /api/books/:id
router.put('/:id', upload.fields([{ name: 'image', maxCount: 1 }, { name: 'pdf', maxCount: 1 }]), (req, res) => {
  const books = db.getBooks();
  const index = books.findIndex(b => b.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Book not found' });
  }

  const book = books[index];
  const { title, author, isbn, category, department, copies, location, description, type } = req.body;

  if (title) book.title = title.trim();
  if (author) book.author = author.trim();
  if (isbn) book.isbn = isbn.trim();
  if (category) book.category = category.trim();
  if (department) book.department = department.trim();
  if (location) book.location = location.trim();
  if (description !== undefined) book.description = description.trim();
  if (type) book.type = type;

  if (copies !== undefined) {
    const newCopies = parseInt(copies);
    const activeBorrowed = db.getBorrowings().filter(b => b.bookId == book.id && (b.status === 'borrowed' || b.status === 'overdue')).length;
    book.copies = Math.max(activeBorrowed, newCopies);
    book.available = Math.max(0, book.copies - activeBorrowed);
  }

  if (req.files) {
    if (req.files.image && req.files.image[0]) {
      book.image = `images/${req.files.image[0].filename}`;
    }
    if (req.files.pdf && req.files.pdf[0]) {
      book.pdf = req.files.pdf[0].filename;
      book.type = 'ebook';
    }
  }

  books[index] = book;
  db.saveBooks(books);

  res.json({ success: true, message: 'Book updated successfully', data: book });
});

// DELETE /api/books/:id
router.delete('/:id', (req, res) => {
  const books = db.getBooks();
  const index = books.findIndex(b => b.id == req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Book not found' });
  }

  const isBorrowed = db.getBorrowings().some(b => b.bookId == req.params.id && (b.status === 'borrowed' || b.status === 'overdue'));
  if (isBorrowed) {
    return res.status(400).json({ success: false, message: 'Cannot delete book: Copies are currently issued to students or faculty' });
  }

  const removed = books.splice(index, 1)[0];
  db.saveBooks(books);

  res.json({ success: true, message: `"${removed.title}" deleted successfully` });
});

// POST /api/books/import
router.post('/import', (req, res) => {
  const { books: importedList } = req.body;
  if (!Array.isArray(importedList) || importedList.length === 0) {
    return res.status(400).json({ success: false, message: 'Invalid or empty books array' });
  }

  const currentBooks = db.getBooks();
  let maxId = Math.max(...currentBooks.map(b => typeof b.id === 'number' ? b.id : 0), 0);
  let count = 0;

  importedList.forEach(item => {
    if (item.title || item.Title) {
      maxId++;
      const copies = parseInt(item.copies || item.Copies || 1);
      currentBooks.push({
        id: maxId,
        title: (item.title || item.Title || 'Imported Book').trim(),
        author: (item.author || item.Author || 'Unknown Author').trim(),
        isbn: item.isbn || item.ISBN || `978-${Math.floor(100 + Math.random() * 899)}-${Math.floor(10000 + Math.random() * 89999)}`,
        category: item.category || item.Category || 'General',
        department: item.department || item.Department || 'General',
        copies: copies,
        available: copies,
        location: item.location || item.Location || 'Shelf A1',
        description: item.description || item.Description || '',
        type: item.type || (item.pdf ? 'ebook' : 'physical'),
        image: item.image || null,
        pdf: item.pdf || null,
        date: new Date().toISOString().split('T')[0],
        rating: '4.0',
        ratingsCount: 1
      });
      count++;
    }
  });

  db.saveBooks(currentBooks);
  res.json({ success: true, message: `Successfully imported ${count} books`, count });
});

module.exports = router;
