/**
 * API Integration Tests for Arcadia Library Management System
 */
const http = require('http');

const BASE = 'http://localhost:5000';

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`${BASE}${path}`, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch(e) { reject(new Error(`Parse error for ${path}: ${data.substring(0, 200)}`)); }
      });
    }).on('error', reject);
  });
}

function post(path, body = {}) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(body);
    const options = {
      hostname: 'localhost', port: 5000,
      path, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) }
    };
    const req = http.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch(e) { reject(new Error(`Parse error for ${path}`)); }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runTests() {
  const results = [];
  
  function test(name, pass, detail = '') {
    results.push({ name, pass, detail });
    console.log(`${pass ? '✅' : '❌'} ${name}${detail ? ' - ' + detail : ''}`);
  }

  try {
    // 1. Health check
    const health = await get('/health');
    test('Health Check', health.status === 'ONLINE', health.version);

    // 2. Books API - physical only
    const books = await get('/api/books?page=1&limit=5&type=physical');
    test('Books API (physical)', books.success && books.total > 0, `Total: ${books.total}, Page: ${books.page}`);
    const allPhysical = books.data.every(b => b.type === 'physical');
    test('Books type filter', allPhysical, allPhysical ? 'All physical' : 'Mixed types found!');

    // 3. E-Books API
    const ebooks = await get('/api/ebooks');
    test('E-Books API', ebooks.success && ebooks.data.length > 0, `Count: ${ebooks.data.length}`);
    const hasImages = ebooks.data.filter(e => e.image).length;
    test('E-Book images mapped', hasImages > 0, `${hasImages}/${ebooks.data.length} have images`);

    // 4. Users API
    const users = await get('/api/users?page=1&limit=5');
    test('Users API (paginated)', users.success && users.total > 0, `Total: ${users.total}`);

    // 5. Borrowings API
    const borrows = await get('/api/borrowings?page=1&limit=5');
    test('Borrowings API', borrows.success, `Total: ${borrows.total || borrows.data?.length}`);

    // 6. Fines API (paginated)
    const fines = await get('/api/fines?page=1&limit=10');
    test('Fines API (paginated)', fines.success && fines.total > 0, `Total: ${fines.total}, Pages: ${fines.totalPages}`);

    // 7. Receipts API (paginated)
    const receipts = await get('/api/receipts?page=1&limit=10');
    test('Receipts API (paginated)', receipts.success && receipts.total > 0, `Total: ${receipts.total}, Pages: ${receipts.totalPages}`);

    // 8. Notifications API
    const notifs = await get('/api/notifications?limit=5');
    test('Notifications API', notifs.success, `Total: ${notifs.total}, Unread: ${notifs.unreadCount}`);

    // 9. Due-soon API
    const dueSoon = await get('/api/notifications/due-soon?days=3');
    test('Due Soon API', dueSoon.success, `Count: ${dueSoon.count}`);

    // 10. Overdue API
    const overdue = await get('/api/notifications/overdue');
    test('Overdue API', overdue.success, `Count: ${overdue.count}`);

    // 11. Live News API
    const news = await get('/api/newspapers/live');
    test('Live News API', news.success !== undefined, news.message || `Articles: ${news.data?.length}`);

    // 12. Newspapers API
    const papers = await get('/api/newspapers');
    test('Newspapers API', papers.success, `Count: ${papers.count}`);

    // 13. Settings API
    const settings = await get('/api/settings');
    test('Settings API', settings.success, 'Settings loaded');

    // 14. Analytics API
    const analytics = await get('/api/analytics/overview');
    test('Analytics API', analytics.success, `Books: ${analytics.data?.totalBooks}, Users: ${analytics.data?.totalUsers}`);

    // 15. WhatsApp templates
    const waTemplates = await get('/api/notifications/whatsapp/templates');
    test('WhatsApp Templates', waTemplates.success && waTemplates.data, Object.keys(waTemplates.data || {}).join(', '));

    // 16. Trigger due-soon notifications
    const notifyDS = await post('/api/notifications/notify-due-soon');
    test('Notify Due Soon (POST)', notifyDS.success, notifyDS.message);

    // 17. Trigger overdue notifications
    const notifyOD = await post('/api/notifications/notify-overdue');
    test('Notify Overdue (POST)', notifyOD.success, notifyOD.message);

    // 18. E-book thumbnail endpoint
    const thumbRes = await new Promise((resolve) => {
      http.get(`${BASE}/api/ebooks/thumbnail/no-cover.jpg`, res => {
        resolve({ status: res.statusCode, type: res.headers['content-type'] });
      }).on('error', () => resolve({ status: 500 }));
    });
    test('E-Book Thumbnail API', thumbRes.status === 200 || thumbRes.status === 404, `Status: ${thumbRes.status}`);

    // Summary
    console.log('\n' + '='.repeat(60));
    const passed = results.filter(r => r.pass).length;
    const failed = results.filter(r => !r.pass).length;
    console.log(`📊 RESULTS: ${passed} passed, ${failed} failed out of ${results.length} tests`);
    
    if (failed > 0) {
      console.log('\n❌ Failed tests:');
      results.filter(r => !r.pass).forEach(r => console.log(`   - ${r.name}: ${r.detail}`));
    }
    
    console.log('='.repeat(60));

  } catch (err) {
    console.error('Test error:', err.message);
  }
}

runTests();
