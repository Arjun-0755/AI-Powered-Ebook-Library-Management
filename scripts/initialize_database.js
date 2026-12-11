const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

console.log('🚀 Initializing Unified Database for Library Management System...');

// 1. Generate Physical Books & merge with E-Book collection
const categories = ['Fiction', 'Non-Fiction', 'Science', 'Technology', 'Computer Science', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'History', 'Biography', 'Business', 'Literature'];
const authors = ['J.K. Rowling', 'George Orwell', 'Jane Austen', 'Charles Dickens', 'Mark Twain', 'Ernest Hemingway', 'F. Scott Fitzgerald', 'Leo Tolstoy', 'Stephen King', 'Agatha Christie', 'Arthur C. Clarke', 'Isaac Asimov', 'H.G. Wells', 'Jules Verne', 'William Shakespeare', 'Rabindranath Tagore', 'R.K. Narayan', 'Chetan Bhagat', 'Arundhati Roy', 'Vikram Seth'];
const titles = ['The Great Gatsby', 'To Kill a Mockingbird', '1984', 'Pride and Prejudice', 'The Catcher in the Rye', 'Animal Farm', 'Lord of the Flies', 'Brave New World', 'The Hobbit', 'The Lord of the Rings', 'Harry Potter', 'The Alchemist', 'The Da Vinci Code', 'Angels and Demons', 'The Lost Symbol', 'Inferno', 'The Shining', 'It', 'The Dark Tower', 'The Stand', 'Dune', 'Foundation', 'I, Robot', 'The Time Machine', 'War of the Worlds', 'The Invisible Man'];
const departmentsList = ['Computer Science', 'Information Technology', 'Electrical and Electronics', 'Mechanical', 'Civil', 'Electronics and Communication', 'Chemical', 'Agri', 'Bio-Medical', 'Bio Technology', 'Robotics', 'M.Tech-CSE', 'AI&DS', 'AI&ML', 'Cyber Security', 'Electrical and Instrumentation'];

const books = [];

// Physical books (ID 1 - 200)
for (let i = 1; i <= 200; i++) {
  const cat = categories[(i - 1) % categories.length];
  const auth = authors[(i - 1) % authors.length];
  const titleBase = titles[(i - 1) % titles.length];
  const dept = departmentsList[(i - 1) % departmentsList.length];
  const copies = ((i * 3) % 5) + 2;
  const available = copies; // Will adjust after borrowings

  books.push({
    id: i,
    title: `${titleBase} (Vol. ${Math.floor((i - 1) / titles.length) + 1})`,
    author: auth,
    isbn: `978-${String(100 + (i % 899)).padStart(3, '0')}-${String(10000 + (i * 123) % 89999).padStart(5, '0')}`,
    category: cat,
    department: dept,
    copies: copies,
    available: available,
    location: `Shelf ${String.fromCharCode(65 + (i % 26))}${((i * 7) % 10) + 1}`,
    description: `Standard edition of ${titleBase} authored by ${auth}. A comprehensive reference for academic and general reading in ${cat}.`,
    type: 'physical',
    image: null,
    pdf: null,
    date: new Date(Date.now() - (i * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
    rating: (3.8 + ((i % 12) / 10)).toFixed(1),
    ratingsCount: (i * 3) % 25 + 5
  });
}

// Merge E-Books from 'E Book/books.json'
const ebookSourcePath = path.join(__dirname, '..', 'E Book', 'books.json');
if (fs.existsSync(ebookSourcePath)) {
  try {
    const rawEbooks = JSON.parse(fs.readFileSync(ebookSourcePath, 'utf8'));
    console.log(`📖 Merging ${rawEbooks.length} digital E-Books from Arcadia repository...`);

    rawEbooks.forEach((eb, idx) => {
      const ebookId = 201 + idx;
      let matchedCategory = 'Technology';
      const deptUpper = (eb.department || '').toUpperCase();
      if (deptUpper.includes('CSE') || deptUpper.includes('IT') || deptUpper.includes('AI')) matchedCategory = 'Computer Science';
      else if (deptUpper.includes('BME') || deptUpper.includes('BIO')) matchedCategory = 'Biology';
      else if (deptUpper.includes('MECH')) matchedCategory = 'Physics';
      else if (deptUpper.includes('CIVIL')) matchedCategory = 'Science';
      else if (deptUpper.includes('CHEM')) matchedCategory = 'Chemistry';

      const pdfFile = eb.pdf || eb.file || null;
      const imgFile = eb.image || null;

      books.push({
        id: ebookId,
        title: eb.title || `E-Book ${idx + 1}`,
        author: eb.author || 'Academic Faculty / Scholar',
        isbn: `978-900-${String(20000 + idx).padStart(5, '0')}`,
        category: matchedCategory,
        department: eb.department || 'Computer Science',
        copies: 100, // E-books have unlimited/virtual availability
        available: 100,
        location: 'Digital Repository / Cloud PDF',
        description: eb.description || `Digital E-Book edition with downloadable PDF and in-browser reading support.`,
        type: 'ebook',
        image: imgFile,
        pdf: pdfFile,
        date: eb.date || '2024-01-01',
        rating: (4.2 + ((idx % 8) / 10)).toFixed(1),
        ratingsCount: (idx * 5) % 40 + 10
      });
    });
  } catch (err) {
    console.warn('Could not read E Book/books.json:', err.message);
  }
}

// 2. Generate 1,033 Users across all 16 departments + Admin accounts
const firstNames = ['Rahul', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Anjali', 'Raj', 'Neha', 'Sanjay', 'Pooja', 'Arjun', 'Kavita', 'Ravi', 'Meera', 'Sunil', 'Divya', 'Manoj', 'Swati', 'Deepak', 'Anita', 'Suresh', 'Geeta', 'Mahesh', 'Jyoti', 'Ramesh', 'Shweta', 'Nitin', 'Pallavi', 'Ashok', 'Kiran', 'Vijay', 'Shilpa', 'Anand', 'Madhuri', 'Prakash', 'Ashwini', 'Dinesh', 'Sunita', 'Ganesh', 'Nanda', 'Harish', 'Lata', 'Ishwar', 'Maya', 'Jayant', 'Rekha', 'Kishor', 'Sonali', 'Laxman', 'Tara', 'Narayan', 'Usha', 'Om', 'Vandana', 'Pramod', 'Yamuna', 'Qadir', 'Zara', 'Farhan', 'Nidhi', 'Gaurav', 'Simran', 'Harsh', 'Isha', 'Jatin', 'Khushi', 'Lalit', 'Mansi', 'Nikhil', 'Ojas', 'Pankaj', 'Qamar', 'Ritika', 'Sahil', 'Tanvi', 'Uday', 'Vaishali', 'Wasim', 'Xavier', 'Yash', 'Zoya'];
const lastNames = ['Sharma', 'Patel', 'Kumar', 'Singh', 'Verma', 'Gupta', 'Joshi', 'Reddy', 'Nair', 'Menon', 'Das', 'Bose', 'Chatterjee', 'Mukherjee', 'Banerjee', 'Roy', 'Sen', 'Pal', 'Ghosh', 'Choudhury', 'Yadav', 'Jha', 'Sinha', 'Thakur', 'Pandey', 'Tiwari', 'Mishra', 'Dubey', 'Tripathi', 'Chauhan', 'Rathore', 'Solanki', 'Parmar', 'Chavda', 'Gohil', 'Jadeja', 'Makwana', 'Baria', 'Gamit', 'Chaudhary', 'Prajapati', 'Modi', 'Shah', 'Mehta', 'Patil', 'Desai', 'Kulkarni', 'Pawar', 'Jadhav', 'More', 'Sawant', 'Naik', 'Gawande', 'Thakre', 'Wankhade', 'Meshram', 'Borkar', 'Kale', 'Suryavanshi', 'Bhosale', 'Shinde', 'Ghorpade', 'Kadam', 'Salunkhe', 'Patankar', 'Gokhale', 'Karpe', 'Joshi', 'Khan', 'Sheikh', 'Sayyid', 'Ansari', 'Shaikh', 'Pathan', 'Momin', 'Qureshi', 'Bagwan', 'Mulla', 'Deshmukh', 'Ingle', 'Wagh', 'Gawali', 'Khandekar', 'Bhalerao', 'Bendre', 'Dixit', 'Gadgil', 'Hinge', 'Jagtap', 'Kamble', 'Londhe', 'Mane', 'Nalawade', 'Pingle', 'Rane', 'Sane', 'Tendulkar', 'Umrania', 'Vaidya', 'Wani', 'Yadav', 'Zambre'];

const users = [];
const departmentVisits = {};
departmentsList.forEach(dept => {
  departmentVisits[dept] = 50 + Math.floor(Math.random() * 40);
});

for (let i = 1; i <= 1033; i++) {
  const fn = firstNames[(i - 1) % firstNames.length];
  const ln = lastNames[(i - 1) % lastNames.length];
  const dept = departmentsList[(i - 1) % departmentsList.length];
  const role = i <= 5 ? 'admin' : (i <= 35 ? 'faculty' : 'student');
  const rollNo = role === 'student' ? `STU${String(i).padStart(4, '0')}` : (role === 'faculty' ? `FAC${String(i).padStart(4, '0')}` : `ADM${String(i).padStart(4, '0')}`);
  const phone = `+9198765432${String((i * 7) % 100).padStart(2, '0')}`;
  const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@${role === 'student' ? 'student' : role === 'faculty' ? 'faculty' : 'admin'}.college.edu`;
  const joinDaysAgo = (i * 2) % 365 + 1;
  const joinDate = new Date(Date.now() - joinDaysAgo * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  users.push({
    id: i,
    firstName: fn,
    lastName: ln,
    username: `${fn.toLowerCase()}${i}`,
    email: email,
    phone: phone,
    rollNo: rollNo,
    department: dept,
    role: role,
    status: (i % 15 === 0) ? 'inactive' : 'active',
    joinDate: joinDate,
    password: 'password123'
  });
}

// Ensure default Admin accounts
users.unshift({
  id: 0,
  firstName: 'System',
  lastName: 'Administrator',
  username: 'admin',
  email: 'admin@gmail.com',
  phone: '+919876543210',
  rollNo: 'ADMIN001',
  department: 'Administration',
  role: 'admin',
  status: 'active',
  joinDate: '2023-01-01',
  password: 'admin123'
});

// 3. Generate 150 Borrowing Records
const borrowings = [];
const today = new Date();

for (let i = 1; i <= 150; i++) {
  const user = users[1 + (i % (users.length - 1))];
  const book = books[(i * 3) % 200]; // Borrowing physical books
  const daysAgo = (i * 3) % 45 + 1;
  const borrowDate = new Date(today.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  const dueDate = new Date(borrowDate.getTime() + 14 * 24 * 60 * 60 * 1000);
  
  let status = 'borrowed';
  let returnDate = null;
  const isReturned = (i % 3 === 0);

  if (isReturned) {
    const returnDays = (i % 2 === 0) ? 10 : 20; // some on time, some late
    returnDate = new Date(borrowDate.getTime() + returnDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    status = (returnDays > 14) ? 'returned_late' : 'returned';
  } else {
    if (today > dueDate) {
      status = 'overdue';
    } else {
      status = 'borrowed';
    }
  }

  borrowings.push({
    id: i,
    bookId: book.id,
    userId: user.id,
    bookTitle: book.title,
    borrowerName: `${user.firstName} ${user.lastName}`,
    borrowerPhone: user.phone,
    borrowerRollNo: user.rollNo,
    borrowerDepartment: user.department,
    borrowDate: borrowDate.toISOString().split('T')[0],
    dueDate: dueDate.toISOString().split('T')[0],
    returnDate: returnDate,
    status: status,
    renewed: (i % 5 === 0) ? 1 : 0
  });

  // If currently checked out, decrease available copies
  if (status === 'borrowed' || status === 'overdue') {
    book.available = Math.max(0, book.available - 1);
  }
}

// 4. Generate 80 Fine Records
const fines = [];
let fineCount = 0;
borrowings.forEach(b => {
  if (fineCount >= 80) return;
  if (b.status === 'overdue' || b.status === 'returned_late') {
    fineCount++;
    const dueDate = new Date(b.dueDate);
    const endDate = b.returnDate ? new Date(b.returnDate) : today;
    const diffDays = Math.max(1, Math.ceil((endDate - dueDate) / (1000 * 60 * 60 * 24)));
    const amount = diffDays * 10;
    const status = (fineCount % 2 === 0) ? 'paid' : 'pending';

    fines.push({
      id: fineCount,
      userId: b.userId,
      bookId: b.bookId,
      borrowingId: b.id,
      userName: b.borrowerName,
      userPhone: b.borrowerPhone,
      bookTitle: b.bookTitle,
      amount: amount,
      reason: `Overdue return by ${diffDays} day(s) (due ${b.dueDate})`,
      status: status,
      date: (b.returnDate || today.toISOString().split('T')[0])
    });
  }
});

// Fill up to 80 fines if needed
while (fineCount < 80) {
  fineCount++;
  const u = users[10 + fineCount];
  const b = books[fineCount % books.length];
  const days = (fineCount % 12) + 2;
  fines.push({
    id: fineCount,
    userId: u.id,
    bookId: b.id,
    borrowingId: fineCount,
    userName: `${u.firstName} ${u.lastName}`,
    userPhone: u.phone,
    bookTitle: b.title,
    amount: days * 10,
    reason: `Book overdue by ${days} days`,
    status: fineCount % 3 === 0 ? 'paid' : 'pending',
    date: new Date(today.getTime() - (fineCount % 20) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });
}

// 5. Generate 100 Alerts
const alerts = [];
const alertTypes = ['due', 'overdue', 'fine', 'reminder'];
for (let i = 1; i <= 100; i++) {
  const type = alertTypes[(i - 1) % alertTypes.length];
  const u = users[1 + (i % (users.length - 1))];
  const daysAgo = (i % 7);
  const alertDate = new Date(today.getTime() - daysAgo * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  let title = '';
  let msg = '';

  if (type === 'due') {
    title = 'Book Return Reminder';
    msg = `Hello ${u.firstName}, your borrowed book is due in 3 days. Kindly return or renew on time.`;
  } else if (type === 'overdue') {
    title = 'URGENT: Overdue Book Notice';
    msg = `Dear ${u.firstName}, your book is overdue! Daily fine of ₹10 is active. Please return immediately.`;
  } else if (type === 'fine') {
    title = 'Fine Balance Alert';
    msg = `Outstanding fine notification for ${u.firstName} (${u.rollNo}). Please settle pending dues at the library desk.`;
  } else {
    title = 'New Library Resource Available';
    msg = `New academic editions in ${u.department} have been cataloged and are ready for circulation.`;
  }

  alerts.push({
    id: i,
    type: type,
    title: title,
    message: msg,
    userId: u.id,
    userName: `${u.firstName} ${u.lastName}`,
    userPhone: u.phone,
    date: alertDate,
    read: (i % 3 === 0),
    priority: (type === 'overdue' ? 'high' : 'medium')
  });
}

// 6. Settings
const settings = {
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

// 7. Copy auxiliary files from E Book if present
function copyIfSourceExists(srcFileName, destFileName) {
  const p = path.join(__dirname, '..', 'E Book', srcFileName);
  const dest = path.join(DATA_DIR, destFileName || srcFileName);
  if (fs.existsSync(p)) {
    try {
      const data = fs.readFileSync(p, 'utf8');
      fs.writeFileSync(dest, data);
      console.log(`✅ Preserved E Book auxiliary file: ${srcFileName} -> ${destFileName || srcFileName}`);
      return;
    } catch (e) {
      console.warn(`Error copying ${srcFileName}:`, e.message);
    }
  }
  if (!fs.existsSync(dest)) {
    fs.writeFileSync(dest, JSON.stringify(srcFileName.endsWith('s.json') ? [] : {}));
  }
}

copyIfSourceExists('domains.json', 'domains.json');
copyIfSourceExists('domain-pdfs.json', 'domain-pdfs.json');
copyIfSourceExists('domain-videos.json', 'domain-videos.json');
copyIfSourceExists('newspapers.json', 'newspapers.json');
copyIfSourceExists('book-requests.json', 'book-requests.json');
copyIfSourceExists('reading-sessions.json', 'reading-sessions.json');
copyIfSourceExists('user-activity.json', 'user-activity.json');
copyIfSourceExists('download-history.json', 'download-history.json');
copyIfSourceExists('chatbot-logs.json', 'chatbot-logs.json');

// Write primary database files
fs.writeFileSync(path.join(DATA_DIR, 'books.json'), JSON.stringify(books, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'users.json'), JSON.stringify(users, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'borrowings.json'), JSON.stringify(borrowings, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'fines.json'), JSON.stringify(fines, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'alerts.json'), JSON.stringify(alerts, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'department-visits.json'), JSON.stringify(departmentVisits, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'settings.json'), JSON.stringify(settings, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'whatsapp-log.json'), JSON.stringify([
  {
    id: 1,
    timestamp: new Date().toISOString(),
    phone: '+919876543210',
    userName: 'Admin User',
    message: 'System alert: Unified Library Management System initial sync completed.',
    status: 'sent',
    type: 'whatsapp-web'
  }
], null, 2));

console.log(`🎉 Database initialization complete!`);
console.log(`📚 Total Books: ${books.length} (${books.filter(b => b.type === 'physical').length} physical, ${books.filter(b => b.type === 'ebook').length} digital e-books)`);
console.log(`👥 Total Users: ${users.length} (${users.filter(u => u.role === 'student').length} students, ${users.filter(u => u.role === 'faculty').length} faculty, ${users.filter(u => u.role === 'admin').length} admins)`);
console.log(`🔄 Borrowing Records: ${borrowings.length}`);
console.log(`💰 Fines Records: ${fines.length}`);
console.log(`🔔 Alerts: ${alerts.length}`);
