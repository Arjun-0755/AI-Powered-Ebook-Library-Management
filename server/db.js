const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Memory cache for high performance (with mtime invalidation)
const cache = {};
const cacheMtime = {};

function getFilePath(filename) {
  return path.join(DATA_DIR, filename);
}

function readJson(filename, defaultValue = []) {
  const fp = getFilePath(filename);
  if (!fs.existsSync(fp)) {
    writeJson(filename, defaultValue);
    return defaultValue;
  }
  try {
    const mtime = fs.statSync(fp).mtimeMs;
    if (cache[filename] && cacheMtime[filename] === mtime) {
      return cache[filename];
    }
    const raw = fs.readFileSync(fp, 'utf8');
    const data = JSON.parse(raw);
    cache[filename] = data;
    cacheMtime[filename] = mtime;
    return data;
  } catch (err) {
    console.error(`Error reading ${filename}:`, err.message);
    return cache[filename] || defaultValue;
  }
}

function writeJson(filename, data) {
  cache[filename] = data;
  const fp = getFilePath(filename);
  const tempPath = `${fp}.tmp`;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, fp);
    cacheMtime[filename] = fs.statSync(fp).mtimeMs;
  } catch (err) {
    console.error(`Error writing ${filename}:`, err.message);
  }
}

module.exports = {
  // Books
  getBooks: () => readJson('books.json', []),
  saveBooks: (data) => writeJson('books.json', data),

  // Users
  getUsers: () => readJson('users.json', []),
  saveUsers: (data) => writeJson('users.json', data),

  // Borrowings
  getBorrowings: () => readJson('borrowings.json', []),
  saveBorrowings: (data) => writeJson('borrowings.json', data),

  // Fines
  getFines: () => readJson('fines.json', []),
  saveFines: (data) => writeJson('fines.json', data),

  // Alerts
  getAlerts: () => readJson('alerts.json', []),
  saveAlerts: (data) => writeJson('alerts.json', data),

  // Settings
  getSettings: () => readJson('settings.json', {}),
  saveSettings: (data) => writeJson('settings.json', data),

  // Domains & Roadmaps
  getDomains: () => readJson('domains.json', {}),
  saveDomains: (data) => writeJson('domains.json', data),

  // Domain PDFs & Videos
  getDomainPdfs: () => readJson('domain-pdfs.json', {}),
  saveDomainPdfs: (data) => writeJson('domain-pdfs.json', data),
  getDomainVideos: () => readJson('domain-videos.json', {}),
  saveDomainVideos: (data) => writeJson('domain-videos.json', data),

  // Newspapers
  getNewspapers: () => readJson('newspapers.json', []),
  saveNewspapers: (data) => writeJson('newspapers.json', data),

  // Book Requests
  getBookRequests: () => readJson('book-requests.json', []),
  saveBookRequests: (data) => writeJson('book-requests.json', data),

  // Receipts
  getReceipts: () => readJson('receipts.json', []),
  saveReceipts: (data) => writeJson('receipts.json', data),

  // Department Visits
  getDepartmentVisits: () => readJson('department-visits.json', {}),
  saveDepartmentVisits: (data) => writeJson('department-visits.json', data),

  // WhatsApp Logs
  getWhatsappLog: () => readJson('whatsapp-log.json', []),
  saveWhatsappLog: (data) => writeJson('whatsapp-log.json', data),

  // Reading Sessions & Time
  getReadingSessions: () => readJson('reading-sessions.json', []),
  saveReadingSessions: (data) => writeJson('reading-sessions.json', data),

  // User Activity
  getUserActivity: () => readJson('user-activity.json', {}),
  saveUserActivity: (data) => writeJson('user-activity.json', data),

  // Download History
  getDownloadHistory: () => readJson('download-history.json', []),
  saveDownloadHistory: (data) => writeJson('download-history.json', data),

  // Chatbot Logs
  getChatbotLogs: () => readJson('chatbot-logs.json', []),
  saveChatbotLogs: (data) => writeJson('chatbot-logs.json', data),

  // Book Reservations / Holds
  getReservations: () => readJson('reservations.json', []),
  saveReservations: (data) => writeJson('reservations.json', data),

  // Bookmarks / Favorites
  getBookmarks: () => readJson('bookmarks.json', []),
  saveBookmarks: (data) => writeJson('bookmarks.json', data),

  // Full backup
  getAllData: () => ({
    books: readJson('books.json', []),
    users: readJson('users.json', []),
    borrowings: readJson('borrowings.json', []),
    fines: readJson('fines.json', []),
    alerts: readJson('alerts.json', []),
    settings: readJson('settings.json', {}),
    domains: readJson('domains.json', {}),
    departmentVisits: readJson('department-visits.json', {}),
    whatsappLog: readJson('whatsapp-log.json', [])
  }),

  restoreAllData: (data) => {
    if (data.books) writeJson('books.json', data.books);
    if (data.users) writeJson('users.json', data.users);
    if (data.borrowings) writeJson('borrowings.json', data.borrowings);
    if (data.fines) writeJson('fines.json', data.fines);
    if (data.alerts) writeJson('alerts.json', data.alerts);
    if (data.settings) writeJson('settings.json', data.settings);
    if (data.domains) writeJson('domains.json', data.domains);
    if (data.departmentVisits) writeJson('department-visits.json', data.departmentVisits);
    if (data.whatsappLog) writeJson('whatsapp-log.json', data.whatsappLog);
  }
};
