/**
 * Comprehensive index.html patch script.
 * Applies all targeted fixes without rebuilding from scratch.
 */

const fs = require('fs');
const path = require('path');

let html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');

console.log('📄 Original size:', html.length, 'chars,', html.split('\n').length, 'lines');

// ============================================================
// FIX 1: Sidebar – Add separate Receipts nav item
// ============================================================
html = html.replace(
  `<div class="nav-link" onclick="switchNav('finesView')">
                    <i class="fas fa-indian-rupee-sign"></i>
                    <span>Fines &amp; Receipts</span>
                    <span class="badge badge-danger" id="sidebarFinesBadge">0</span>
                </div>
                <div class="nav-link admin-only" onclick="switchNav('usersView')">`,
  `<div class="nav-link" onclick="switchNav('finesView')">
                    <i class="fas fa-indian-rupee-sign"></i>
                    <span>Fines</span>
                    <span class="badge badge-danger" id="sidebarFinesBadge">0</span>
                </div>
                <div class="nav-link" onclick="switchNav('receiptsView')">
                    <i class="fas fa-receipt"></i>
                    <span>Receipts</span>
                    <span class="badge badge-success" id="sidebarReceiptsBadge">0</span>
                </div>
                <div class="nav-link admin-only" onclick="switchNav('usersView'")`
);

// ============================================================
// FIX 2: Books Catalog – Remove "All Types" option (force physical), 
//         update title to say Physical Books only
// ============================================================
html = html.replace(
  `<h2>Books Inventory &amp; Management</h2>
                            <p>Complete repository of 269 physical library titles and digital textbooks</p>`,
  `<h2>Books Catalog – Physical Collection</h2>
                            <p>Browse and manage 200 physical library books with availability, shelf location, and borrowing status</p>`
);

// Remove the type filter in booksView (replace with hidden type=physical input)
html = html.replace(
  `<select id="booksTypeFilter" class="select-filter" onchange="loadBooksTable()">
                                    <option value="all">All Types (Physical &amp; E-Books)</option>
                                    <option value="physical">Physical Books Only</option>
                                    <option value="ebook">Digital E-Books Only</option>
                                </select>`,
  `<input type="hidden" id="booksTypeFilter" value="physical">`
);

// ============================================================
// FIX 3: Digital E-Books – Add cover thumbnail support
// ============================================================
html = html.replace(
  `function renderEbooksGrid(list) {
            const grid = document.getElementById('ebooksGridContainer');
            if (list.length === 0) {
                grid.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">No digital e-books found.</p>';
                return;
            }

            grid.innerHTML = list.map(eb => \`
                <div class="card" style="margin-bottom: 0; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                            <span class="badge badge-primary">\${eb.department || 'General'}</span>
                            <span class="badge badge-success"><i class="fas fa-check"></i> PDF</span>
                        </div>
                        <h4 style="font-size: 1.05rem; font-weight: 700; margin-bottom: 0.35rem; color: var(--text-main);">\${eb.title}</h4>
                        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.75rem;">by \${eb.author}</p>
                        <p style="font-size: 0.82rem; color: var(--text-muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                            \${eb.description || 'Full digital edition with high-resolution diagrams and academic formulas.'}
                        </p>
                    </div>
                    <div style="margin-top: 1.25rem; display: flex; gap: 0.5rem;">
                        <button class="btn btn-primary btn-sm" style="flex: 1;" onclick="openPdfViewer('\${eb.title}', '\${eb.pdf}')">
                            <i class="fas fa-book-open"></i> Read PDF
                        </button>
                        <a href="/api/ebooks/download/\${eb.pdf}" class="btn btn-outline btn-sm" title="Download Offline Copy" download>
                            <i class="fas fa-download"></i>
                        </a>
                    </div>
                </div>
            \`).join('');
        }`,
  `function renderEbooksGrid(list) {
            const grid = document.getElementById('ebooksGridContainer');
            if (list.length === 0) {
                grid.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align:center; padding: 2rem;">No digital e-books found.</p>';
                return;
            }

            grid.innerHTML = list.map(eb => {
                const imgSrc = eb.image ? \`/uploads/\${eb.image}\` : \`/api/ebooks/thumbnail/no-cover.jpg\`;
                const deptLabel = (eb.department || 'General').split('/')[0].trim();
                const pdfFile = eb.pdf ? encodeURIComponent(eb.pdf) : '';
                return \`
                <div class="card ebook-card" style="margin-bottom: 0; display: flex; flex-direction: column; overflow: hidden; padding: 0;">
                    <div style="position: relative; height: 180px; overflow: hidden; background: var(--bg-body);">
                        <img src="\${imgSrc}" alt="\${escapeHtml(eb.title)}" 
                             style="width: 100%; height: 100%; object-fit: cover;"
                             onerror="this.src='/api/ebooks/thumbnail/fallback.jpg'; this.onerror=null; this.style='object-fit:contain; padding:1rem; background:var(--bg-body);'">
                        <span class="badge badge-danger" style="position: absolute; top: 8px; right: 8px; font-size: 0.7rem;">PDF</span>
                    </div>
                    <div style="padding: 1rem; display: flex; flex-direction: column; flex: 1; justify-content: space-between;">
                        <div>
                            <span class="badge badge-primary" style="font-size: 0.72rem; margin-bottom: 0.5rem;">\${escapeHtml(deptLabel)}</span>
                            <h4 style="font-size: 0.95rem; font-weight: 700; margin-bottom: 0.25rem; color: var(--text-main); line-height: 1.3;">\${escapeHtml(eb.title)}</h4>
                            <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.5rem;">by \${escapeHtml(eb.author)}</p>
                            <p style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                                \${escapeHtml(eb.description || 'Full digital edition available for online reading and download.')}
                            </p>
                        </div>
                        <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
                            \${pdfFile ? \`
                            <button class="btn btn-primary btn-sm" style="flex: 1;" onclick="openPdfViewer('\${escapeHtml(eb.title)}', '\${eb.pdf}')">
                                <i class="fas fa-book-open"></i> Read
                            </button>
                            <a href="/api/ebooks/download/\${pdfFile}" class="btn btn-outline btn-sm" title="Download PDF" download>
                                <i class="fas fa-download"></i>
                            </a>\` : '<span style="color:var(--text-muted); font-size:0.8rem;">No PDF linked</span>'}
                        </div>
                    </div>
                </div>\`;
            }).join('');
        }`
);

// ============================================================
// FIX 4: loadBooksTable – Always fetch type=physical
// ============================================================
html = html.replace(
  `const url = \`/api/books?page=\${page}&limit=20&search=\${encodeURIComponent(search)}&type=\${type}&category=\${category}&department=\${department}\`;`,
  `const url = \`/api/books?page=\${page}&limit=20&search=\${encodeURIComponent(search)}&type=physical&category=\${category}&department=\${department}\`;`
);

// ============================================================
// FIX 5: User Management table – remove duplicate email column, 
//         add max-width to prevent overflow
// ============================================================
html = html.replace(
  `<th>Member Name</th>
                                         <th>Roll Number</th>
                                         <th>Department</th>
                                         <th>Institutional Email</th>
                                         <th>Phone</th>
                                         <th>Role</th>
                                         <th>Status</th>
                                         <th style="text-align: right;">Actions</th>`,
  `<th>Member Name</th>
                                         <th>Roll No.</th>
                                         <th>Department</th>
                                         <th>Phone</th>
                                         <th>Role</th>
                                         <th>Status</th>
                                         <th style="text-align: right;">Actions</th>`
);

// Fix the user rows template to remove duplicate email cell
html = html.replace(
  `result.data.map(u => \`
                        <tr>
                            <td>
                                <div style="font-weight: 700;">\${u.firstName} \${u.lastName}</div>
                                <small style="color: var(--text-muted);">\${u.email}</small>
                            </td>
                            <td><code style="font-size: 0.85rem;">\${u.rollNo}</code></td>
                            <td>\${u.department}</td>
                            <td>\${u.email}</td>
                            <td>\${u.phone}</td>`,
  `result.data.map(u => \`
                        <tr>
                            <td style="max-width: 180px;">
                                <div style="font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${u.firstName} \${u.lastName}</div>
                                <small style="color: var(--text-muted); font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;">\${u.email}</small>
                            </td>
                            <td><code style="font-size: 0.82rem;">\${u.rollNo}</code></td>
                            <td style="max-width: 140px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${u.department}</td>
                            <td>\${u.phone}</td>`
);

// ============================================================
// FIX 6: Add Receipts view panel (insert before settingsView)
// ============================================================
html = html.replace(
  `<!-- ==========================================`,
  `<!-- ==========================================
                <!-- VIEW: RECEIPTS MANAGEMENT -->
                <!-- ========================================== -->
                <div class="view-panel" id="receiptsView" style="display: none;">
                    <div class="page-header">
                        <div class="page-title">
                            <h2>Payment Receipts</h2>
                            <p>All verified fine payment receipts with unique receipt numbers and transaction details</p>
                        </div>
                        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
                            <button class="btn btn-outline btn-sm" onclick="exportReceiptsData('csv')"><i class="fas fa-file-csv"></i> CSV</button>
                            <button class="btn btn-outline btn-sm" onclick="exportReceiptsData('pdf')"><i class="fas fa-file-pdf"></i> PDF Report</button>
                        </div>
                    </div>

                    <!-- Revenue Summary -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem;">
                        <div class="card" style="margin-bottom: 0; border-left: 4px solid var(--success);">
                            <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">TOTAL REVENUE COLLECTED</div>
                            <div style="font-size: 2rem; font-weight: 800; color: var(--success); margin-top: 0.2rem;" id="receiptsTotalRevenue">₹0</div>
                        </div>
                        <div class="card" style="margin-bottom: 0; border-left: 4px solid var(--primary);">
                            <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">TODAY'S COLLECTION</div>
                            <div style="font-size: 2rem; font-weight: 800; color: var(--primary); margin-top: 0.2rem;" id="receiptsTodayRevenue">₹0</div>
                        </div>
                        <div class="card" style="margin-bottom: 0; border-left: 4px solid var(--accent);">
                            <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">TOTAL RECEIPTS ISSUED</div>
                            <div style="font-size: 2rem; font-weight: 800; color: var(--accent); margin-top: 0.2rem;" id="receiptsTotalCount">0</div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="table-controls">
                            <div class="filter-group">
                                <input type="text" id="receiptsSearchInput" class="select-filter" style="width: 250px;" placeholder="Search receipt no, name, book..." oninput="loadReceiptsTable()">
                                <select id="receiptsPaymentFilter" class="select-filter" onchange="loadReceiptsTable()">
                                    <option value="all">All Payment Methods</option>
                                    <option value="UPI">UPI / QR Code</option>
                                    <option value="Cash">Cash</option>
                                    <option value="Debit">Debit Card</option>
                                    <option value="Net">Net Banking</option>
                                </select>
                                <select id="receiptsPerPage" class="select-filter" onchange="changeReceiptsPerPage(this.value)">
                                    <option value="10">10 / page</option>
                                    <option value="20" selected>20 / page</option>
                                    <option value="50">50 / page</option>
                                </select>
                            </div>
                        </div>

                        <div class="table-responsive">
                            <table class="modern-table">
                                <thead>
                                    <tr>
                                        <th>Receipt Number</th>
                                        <th>Member Name</th>
                                        <th>Book Title</th>
                                        <th>Amount</th>
                                        <th>Payment Method</th>
                                        <th>Transaction ID</th>
                                        <th>Paid Date</th>
                                        <th style="text-align: right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="receiptsTableBody">
                                    <!-- Populated by JS -->
                                </tbody>
                            </table>
                        </div>

                        <div class="pagination-container">
                            <div class="pagination-info" id="receiptsPaginationInfo">Loading receipts...</div>
                            <div class="pagination-nav" id="receiptsPaginationNav"></div>
                        </div>
                    </div>
                </div>

                <!-- ==========================================
`
);

// ============================================================
// FIX 7: switchNav – add receiptsView and load function
// ============================================================
html = html.replace(
  `else if (viewId === 'newspapersView') loadNewspapersGrid();
            else if (viewId === 'settingsView') loadSettings();`,
  `else if (viewId === 'newspapersView') loadNewspapersGrid();
            else if (viewId === 'receiptsView') loadReceiptsTable();
            else if (viewId === 'settingsView') loadSettings();`
);

// ============================================================
// FIX 8: loadBooksTable – add physical book cover display
// ============================================================
html = html.replace(
  `tbody.innerHTML = result.data.map(b => \`
                        <tr>
                            <td>
                                <div style="font-weight: 700; color: var(--text-main);">\${b.title}</div>
                                <div style="font-size: 0.8rem; color: var(--text-muted);">\${b.author}</div>
                            </td>`,
  `tbody.innerHTML = result.data.map(b => {
                        const imgUrl = b.image ? \`/uploads/\${b.image}\` : null;
                        return \`
                        <tr>
                            <td>
                                <div style="display: flex; align-items: center; gap: 0.75rem;">
                                    \${imgUrl ? \`<img src="\${imgUrl}" alt="" style="width:40px; height:52px; object-fit:cover; border-radius:4px; border: 1px solid var(--border);" onerror="this.style.display='none'">\` : \`<div style="width:40px; height:52px; border-radius:4px; background:var(--primary-light); display:flex; align-items:center; justify-content:center;"><i class="fas fa-book" style="color:var(--primary); font-size:1.1rem;"></i></div>\`}
                                    <div>
                                        <div style="font-weight: 700; color: var(--text-main);">\${b.title}</div>
                                        <div style="font-size: 0.8rem; color: var(--text-muted);">\${b.author}</div>
                                    </div>
                                </div>
                            </td>`
);

// Close the map function (add return and backtick closure properly)
html = html.replace(
  `}).join('');

                    // Pagination controls
                    renderPaginationControls(
                        result.total,
                        result.page,
                        result.totalPages,
                        'booksPaginationInfo',
                        'booksPaginationNav',
                        (p) => { AppState.booksPage = p; loadBooksTable(); }
                    );`,
  `; }).join('');

                    // Pagination controls
                    renderPaginationControls(
                        result.total,
                        result.page,
                        result.totalPages,
                        'booksPaginationInfo',
                        'booksPaginationNav',
                        (p) => { AppState.booksPage = p; loadBooksTable(); }
                    );`
);

// ============================================================
// FIX 9: loadFinesTable – add pagination support
// ============================================================
html = html.replace(
  `async function loadFinesTable() {
            const tbody = document.getElementById('finesTableBody');
            const search = document.getElementById('finesSearchInput')?.value || '';
            const status = document.getElementById('finesStatusFilter')?.value || 'all';

            try {
                const res = await fetch(\`/api/fines?status=\${status}&search=\${encodeURIComponent(search)}\`);`,
  `async function loadFinesTable() {
            const tbody = document.getElementById('finesTableBody');
            const search = document.getElementById('finesSearchInput')?.value || '';
            const status = document.getElementById('finesStatusFilter')?.value || 'all';
            const page = AppState.finesPage || 1;
            const limit = AppState.finesPerPage || 20;

            try {
                const res = await fetch(\`/api/fines?status=\${status}&search=\${encodeURIComponent(search)}&page=\${page}&limit=\${limit}\`);`
);

// Add pagination render after fines table is populated
html = html.replace(
  `                     tbody.innerHTML = result.data.map(f => \`
                        <tr>
                            <td><strong>\${f.userName}</strong></td>
                            <td>\${f.userPhone}</td>
                            <td>\${f.bookTitle}</td>
                            <td><strong style="color: \${f.status === 'paid' ? 'var(--success)' : 'var(--danger)'};">₹\${f.amount}</strong></td>
                            <td><small>\${f.reason}</small></td>
                            <td>
                                <span class="badge \${f.status === 'paid' ? 'badge-success' : 'badge-danger'}">
                                    \${f.status === 'paid' ? 'PAID' : 'PENDING'}
                                </span>
                            </td>
                            <td>\${f.date}</td>
                            <td style="text-align: right;">
                                <div class="action-btns" style="justify-content: flex-end;">
                                    \${f.status === 'pending' ? \`
                                        <button class="btn btn-success btn-sm" onclick="markFinePaid(\${f.id})"><i class="fas fa-check"></i> Clear Fine</button>
                                    \` : \`<span style="font-size: 0.78rem; color: var(--success);"><i class="fas fa-receipt"></i> Paid</span>\`}
                                    <button class="btn-icon wa" title="WhatsApp Reminder" onclick="sendWhatsAppMessage('\${f.userPhone}', 'Dear \${f.userName}, you have an outstanding fine of ₹\${f.amount} (\${f.reason}). Please settle at the desk. - Arcadia Library')">
                                        <i class="fab fa-whatsapp"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    \`).join('');
                }
            } catch (e) {}
        }`,
  `                     tbody.innerHTML = result.data.map(f => \`
                        <tr>
                            <td>
                                <div style="font-weight: 700;">\${f.userName}</div>
                                \${f.receiptNumber ? \`<small style="color: var(--success); font-size: 0.75rem;"><i class="fas fa-receipt"></i> \${f.receiptNumber}</small>\` : ''}
                            </td>
                            <td><small>\${f.userPhone}</small></td>
                            <td style="max-width: 180px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${f.bookTitle}</td>
                            <td><strong style="color: \${f.status === 'paid' ? 'var(--success)' : 'var(--danger)'};">₹\${f.amount}</strong></td>
                            <td style="max-width: 160px;"><small style="color: var(--text-muted);">\${f.reason}</small></td>
                            <td>
                                <span class="badge \${f.status === 'paid' ? 'badge-success' : 'badge-danger'}">
                                    \${f.status === 'paid' ? 'PAID' : 'PENDING'}
                                </span>
                            </td>
                            <td><small>\${f.paidDate || f.date}</small></td>
                            <td style="text-align: right;">
                                <div class="action-btns" style="justify-content: flex-end;">
                                    \${f.status === 'pending' ? \`
                                        <button class="btn btn-success btn-sm" onclick="markFinePaid(\${f.id})"><i class="fas fa-check"></i> Pay</button>
                                    \` : \`<button class="btn btn-outline btn-sm" onclick="printReceipt('\${f.receiptNumber || ''}')"><i class="fas fa-print"></i></button>\`}
                                    <button class="btn-icon wa" title="WhatsApp Reminder" onclick="sendFineWhatsApp('\${f.userPhone}', '\${f.userName}', \${f.amount}, '\${f.reason}')">
                                        <i class="fab fa-whatsapp"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    \`).join('');

                    renderPaginationControls(
                        result.total,
                        result.page,
                        result.totalPages,
                        'finesPaginationInfo',
                        'finesPaginationNav',
                        (p) => { AppState.finesPage = p; loadFinesTable(); }
                    );
                }
            } catch (e) { console.error('Fines load error:', e); }
        }`
);

// ============================================================
// FIX 10: markFinePaid – add payment method selector
// ============================================================
html = html.replace(
  `async function markFinePaid(fineId) {
            try {
                const res = await fetch(\`/api/fines/\${fineId}/pay\`, { method: 'PUT' });
                const result = await res.json();
                if (result.success) {
                    showToast(result.message, 'success');
                    loadFinesTable();
                    refreshDashboard();
                }
            } catch (e) {
                showToast('Failed to mark fine paid', 'error');
            }
        }`,
  `async function markFinePaid(fineId) {
            const methods = ['UPI / QR Code', 'Cash', 'Debit Card', 'Net Banking'];
            const methodChoices = methods.map((m, i) => \`\${i+1}. \${m}\`).join('\\n');
            const choice = prompt(\`Select payment method:\\n\${methodChoices}\\n\\nEnter number (1-4):\`);
            const paymentMethod = methods[parseInt(choice) - 1] || 'Cash';

            try {
                const res = await fetch(\`/api/fines/\${fineId}/pay\`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ paymentMethod })
                });
                const result = await res.json();
                if (result.success) {
                    showToast(result.message, 'success');
                    loadFinesTable();
                    refreshDashboard();
                    // Auto-open receipts view after payment
                    if (confirm('Fine paid! Would you like to view the receipt?')) {
                        switchNav('receiptsView');
                    }
                }
            } catch (e) {
                showToast('Failed to mark fine paid', 'error');
            }
        }

        function sendFineWhatsApp(phone, name, amount, reason) {
            const msg = \`Dear \${name},\\n\\nYou have an outstanding library fine of ₹\${amount}.\\nReason: \${reason}\\n\\nKindly settle the dues at the library counter.\\n\\nArcadia Central Library\`;
            sendWhatsAppMessage(phone, msg);
        }

        function printReceipt(receiptNumber) {
            if (!receiptNumber) return showToast('No receipt number found', 'error');
            const printWin = window.open('', '_blank');
            printWin.document.write(\`<html><head><title>Receipt \${receiptNumber}</title><style>body{font-family:Arial,sans-serif;padding:2rem;max-width:600px;margin:auto;} h2{text-align:center;} table{width:100%;border-collapse:collapse;} td,th{padding:0.5rem;border:1px solid #ddd;text-align:left;} .footer{text-align:center;margin-top:2rem;font-size:0.85rem;color:#666;}</style></head><body>\`);
            fetch(\`/api/receipts/\${receiptNumber}\`).then(r => r.json()).then(res => {
                if (res.success) {
                    const r = res.data;
                    printWin.document.write(\`
                        <div style="border: 2px solid #2563eb; border-radius:8px; padding: 1.5rem;">
                        <h2 style="color:#2563eb;">ARCADIA CENTRAL LIBRARY</h2>
                        <p style="text-align:center; color:#666;">Official Payment Receipt</p>
                        <table>
                            <tr><th>Receipt No.</th><td><strong>\${r.receiptNumber}</strong></td></tr>
                            <tr><th>Member Name</th><td>\${r.userName}</td></tr>
                            <tr><th>Book Title</th><td>\${r.bookTitle}</td></tr>
                            <tr><th>Amount Paid</th><td style="color:green; font-weight:bold;">₹\${r.amount}</td></tr>
                            <tr><th>Payment Method</th><td>\${r.paymentMethod}</td></tr>
                            <tr><th>Transaction ID</th><td>\${r.transactionId}</td></tr>
                            <tr><th>Payment Date</th><td>\${r.paidDate}</td></tr>
                            <tr><th>Issued By</th><td>\${r.issuedBy}</td></tr>
                        </table>
                        <div class="footer">This is a computer-generated receipt. No signature required.<br>Arcadia Central Library Management System v4.0</div>
                        </div>
                    \`);
                    printWin.document.write('</body></html>');
                    printWin.document.close();
                    printWin.print();
                }
            });
        }

        async function loadReceiptsTable() {
            const tbody = document.getElementById('receiptsTableBody');
            if (!tbody) return;
            const search = document.getElementById('receiptsSearchInput')?.value || '';
            const paymentMethod = document.getElementById('receiptsPaymentFilter')?.value || 'all';
            const page = AppState.receiptsPage || 1;
            const limit = AppState.receiptsPerPage || 20;

            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 2rem;"><i class="fas fa-spinner fa-spin"></i> Loading receipts...</td></tr>';

            try {
                const res = await fetch(\`/api/receipts?page=\${page}&limit=\${limit}&search=\${encodeURIComponent(search)}&paymentMethod=\${encodeURIComponent(paymentMethod)}\`);
                const result = await res.json();

                if (result.success) {
                    // Update summary cards
                    if (document.getElementById('receiptsTotalRevenue')) {
                        document.getElementById('receiptsTotalRevenue').textContent = \`₹\${(result.totalRevenue || 0).toLocaleString()}\`;
                        document.getElementById('receiptsTodayRevenue').textContent = \`₹\${(result.todayRevenue || 0).toLocaleString()}\`;
                        document.getElementById('receiptsTotalCount').textContent = result.total;
                    }
                    if (document.getElementById('sidebarReceiptsBadge')) {
                        document.getElementById('sidebarReceiptsBadge').textContent = result.total;
                    }

                    if (result.data.length === 0) {
                        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 2rem; color: var(--text-muted);">No receipts found.</td></tr>';
                        return;
                    }

                    tbody.innerHTML = result.data.map(r => \`
                        <tr>
                            <td>
                                <code style="font-size: 0.82rem; color: var(--success); font-weight: 700;">\${r.receiptNumber}</code>
                            </td>
                            <td>
                                <div style="font-weight: 700;">\${r.userName}</div>
                                <small style="color: var(--text-muted);">\${r.userPhone}</small>
                            </td>
                            <td style="max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${r.bookTitle}</td>
                            <td><strong style="color: var(--success);">₹\${r.amount}</strong></td>
                            <td><span class="badge badge-primary">\${r.paymentMethod}</span></td>
                            <td><code style="font-size: 0.75rem;">\${r.transactionId}</code></td>
                            <td><small>\${r.paidDate}</small></td>
                            <td style="text-align: right;">
                                <div class="action-btns" style="justify-content: flex-end;">
                                    <button class="btn btn-outline btn-sm" onclick="printReceipt('\${r.receiptNumber}')" title="Print Receipt">
                                        <i class="fas fa-print"></i>
                                    </button>
                                    <button class="btn-icon wa" onclick="sendWhatsAppMessage('\${r.userPhone}', 'Dear \${r.userName}, payment receipt \${r.receiptNumber} confirmed. Amount: ₹\${r.amount}. Transaction: \${r.transactionId}. - Arcadia Library')" title="Send Receipt via WhatsApp">
                                        <i class="fab fa-whatsapp"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    \`).join('');

                    renderPaginationControls(
                        result.total,
                        result.page,
                        result.totalPages,
                        'receiptsPaginationInfo',
                        'receiptsPaginationNav',
                        (p) => { AppState.receiptsPage = p; loadReceiptsTable(); }
                    );
                }
            } catch (e) { console.error('Receipts load error:', e); }
        }

        function changeReceiptsPerPage(val) {
            AppState.receiptsPerPage = parseInt(val);
            AppState.receiptsPage = 1;
            loadReceiptsTable();
        }

        async function exportReceiptsData(format) {
            try {
                const res = await fetch('/api/receipts?limit=1000');
                const result = await res.json();
                if (!result.success || !result.data.length) return showToast('No receipts to export', 'info');
                const data = result.data;
                if (format === 'csv') {
                    const ws = XLSX.utils.json_to_sheet(data.map(r => ({
                        Receipt: r.receiptNumber, Name: r.userName, Book: r.bookTitle,
                        Amount: r.amount, Method: r.paymentMethod, TransactionID: r.transactionId, Date: r.paidDate
                    })));
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, 'Receipts');
                    XLSX.writeFile(wb, \`receipts_\${Date.now()}.csv\`);
                    showToast(\`Exported \${data.length} receipts to CSV!\`, 'success');
                } else if (format === 'pdf') {
                    const { jsPDF } = window.jspdf;
                    const doc = new jsPDF();
                    doc.text('Arcadia Central Library - Payment Receipts Register', 14, 15);
                    doc.autoTable({
                        startY: 20,
                        head: [['Receipt No.', 'Member', 'Amount', 'Method', 'Date']],
                        body: data.slice(0, 100).map(r => [r.receiptNumber, r.userName.slice(0, 20), \`₹\${r.amount}\`, r.paymentMethod, r.paidDate]),
                        styles: { fontSize: 8 }
                    });
                    doc.save('receipts_report.pdf');
                    showToast('PDF export complete!', 'success');
                }
            } catch (e) { showToast('Export failed', 'error'); }
        }`
);

// ============================================================
// FIX 11: AppState – add receipts/fines page state
// ============================================================
html = html.replace(
  `const AppState = {
            currentUser: null,
            books: [],
            ebooks: [],
            borrowings: [],
            fines: [],
            users: [],
            domains: {},
            settings: {},
            booksPage: 1,
            usersPage: 1,
            usersPerPage: 25,
            borrowingsPage: 1,
            charts: {}
        };`,
  `const AppState = {
            currentUser: null,
            books: [],
            ebooks: [],
            borrowings: [],
            fines: [],
            users: [],
            domains: {},
            settings: {},
            booksPage: 1,
            usersPage: 1,
            usersPerPage: 25,
            borrowingsPage: 1,
            finesPage: 1,
            finesPerPage: 20,
            receiptsPage: 1,
            receiptsPerPage: 20,
            charts: {}
        };`
);

// ============================================================
// FIX 12: Newspapers – replace simple grid with richer AI news UI
// ============================================================
html = html.replace(
  `<div class="view-panel" id="newspapersView" style="display: none;">
                    <div class="page-header">
                        <div class="page-title">
                            <h2>Daily Newspapers &amp; Research Periodicals</h2>
                            <p>Digital archive of daily press releases, national newspapers, and academic journals</p>
                        </div>
                        <button class="btn btn-primary btn-sm admin-only" onclick="openModal('uploadNewspaperModal')"><i class="fas fa-upload"></i> Upload Newspaper Edition</button>
                    </div>

                    <div class="card">
                        <div id="newspapersContainer" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem;">
                            <!-- Populated dynamically -->
                        </div>
                    </div>
                </div>`,
  `<div class="view-panel" id="newspapersView" style="display: none;">
                    <div class="page-header">
                        <div class="page-title">
                            <h2><i class="fas fa-newspaper" style="color: var(--primary);"></i> AI-Powered Daily News</h2>
                            <p>Live trending technology, AI, science &amp; education headlines with AI summarization</p>
                        </div>
                        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
                            <button class="btn btn-primary btn-sm" onclick="fetchLiveNews()"><i class="fas fa-sync"></i> Refresh News</button>
                            <button class="btn btn-outline btn-sm admin-only" onclick="openModal('uploadNewspaperModal')"><i class="fas fa-upload"></i> Upload Edition</button>
                        </div>
                    </div>

                    <!-- Filters -->
                    <div class="card" style="margin-bottom: 1.5rem;">
                        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center;">
                            <input type="text" id="newsSearchInput" class="select-filter" style="width: 250px;" placeholder="Search headlines..." oninput="filterNewsGrid()">
                            <select id="newsCategoryFilter" class="select-filter" onchange="filterNewsGrid()">
                                <option value="all">All Categories</option>
                                <option value="Technology">Technology</option>
                                <option value="Artificial Intelligence">AI &amp; Machine Learning</option>
                                <option value="Science">Science</option>
                                <option value="Education">Education</option>
                                <option value="Cybersecurity">Cybersecurity</option>
                            </select>
                            <div style="margin-left: auto; font-size: 0.82rem; color: var(--text-muted);" id="newsLastUpdated">Auto-refreshes daily</div>
                        </div>
                    </div>

                    <!-- News Grid -->
                    <div id="newsGridContainer" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem;">
                        <!-- Populated dynamically -->
                    </div>

                    <!-- Uploaded Newspaper Editions -->
                    <div class="card">
                        <div class="card-header">
                            <div class="card-title"><i class="fas fa-archive" style="color: var(--accent);"></i> Library Newspaper Archive</div>
                        </div>
                        <div id="newspapersContainer" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.25rem;">
                            <p style="color: var(--text-muted); grid-column: 1/-1; text-align: center; padding: 1rem;">Loading archive...</p>
                        </div>
                    </div>
                </div>`
);

// ============================================================
// FIX 13: loadNewspapersGrid – add live news fetching from RSS
// ============================================================
html = html.replace(
  `// ------------------ NEWSPAPERS &amp; PERIODICALS ------------------
        async function loadNewspapersGrid() {
            const container = document.getElementById('newspapersContainer');
            try {
                const res = await fetch('/api/newspapers');
                const result = await res.json();
                if (result.success &amp;&amp; result.data.length > 0) {
                    container.innerHTML = result.data.map(np => \`
                        <div class="card" style="margin-bottom: 0;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                                <span class="badge badge-primary"><i class="fas fa-newspaper"></i> Daily Press</span>
                                <small style="color: var(--text-muted);">\${np.date}</small>
                            </div>
                            <h4 style="margin-bottom: 0.5rem;">\${np.title || 'National Daily'}</h4>
                            <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">Pages available: \${np.pages ? np.pages.length : 1} digital sheets</p>
                            \${(np.pages &amp;&amp; np.pages[0]) ? \`
                                <a href="/api/ebooks/file/\${np.pages[0]}" target="_blank" class="btn btn-primary btn-sm" style="width: 100%;">
                                    <i class="fas fa-eye"></i> Read Newspaper
                                </a>
                            \` : '<span style="color: var(--text-muted); font-size: 0.8rem;">Archive processing</span>'}
                        </div>
                    \`).join('');
                } else {
                    container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">No newspaper editions uploaded yet. Admins can upload using the button above.</p>';
                }
            } catch (e) {}
        }`,
  `// ------------------ NEWSPAPERS &amp; AI NEWS ------------------
        const AppNews = { articles: [], filtered: [] };

        async function loadNewspapersGrid() {
            await Promise.all([fetchLiveNews(), loadArchivedNewspapers()]);
        }

        async function loadArchivedNewspapers() {
            const container = document.getElementById('newspapersContainer');
            if (!container) return;
            try {
                const res = await fetch('/api/newspapers');
                const result = await res.json();
                if (result.success &amp;&amp; result.data.length > 0) {
                    container.innerHTML = result.data.map(np => \`
                        <div class="card" style="margin-bottom: 0;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                                <span class="badge badge-primary"><i class="fas fa-newspaper"></i> Edition</span>
                                <small style="color: var(--text-muted);">\${np.date}</small>
                            </div>
                            <h4 style="margin-bottom: 0.5rem;">\${np.title || 'Daily Edition'}</h4>
                            <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">\${np.pages ? np.pages.length : 1} digital page(s)</p>
                            \${(np.pages &amp;&amp; np.pages[0]) ? \`
                                <a href="/api/ebooks/file/\${np.pages[0]}" target="_blank" class="btn btn-primary btn-sm" style="width: 100%;">
                                    <i class="fas fa-eye"></i> Read Edition
                                </a>
                            \` : '<span style="color: var(--text-muted); font-size: 0.8rem;">File processing</span>'}
                        </div>
                    \`).join('');
                } else {
                    container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align:center; padding: 1rem;">No archived editions uploaded yet.</p>';
                }
            } catch (e) {}
        }

        async function fetchLiveNews() {
            const container = document.getElementById('newsGridContainer');
            if (!container) return;

            container.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 2rem;"><i class="fas fa-spinner fa-spin fa-2x" style="color: var(--primary);"></i><p style="margin-top:1rem; color: var(--text-muted);">Fetching latest news...</p></div>';

            try {
                const res = await fetch('/api/newspapers/live');
                const result = await res.json();

                if (result.success &amp;&amp; result.data &amp;&amp; result.data.length > 0) {
                    AppNews.articles = result.data;
                    AppNews.filtered = result.data;
                    renderNewsGrid(result.data);
                    if (document.getElementById('newsLastUpdated')) {
                        document.getElementById('newsLastUpdated').textContent = 'Updated: ' + new Date().toLocaleTimeString('en-IN');
                    }
                } else {
                    renderNewsGrid([]);
                }
            } catch (e) {
                renderNewsGrid([]);
            }
        }

        function renderNewsGrid(articles) {
            const container = document.getElementById('newsGridContainer');
            if (!container) return;

            if (!articles || articles.length === 0) {
                container.innerHTML = \`
                    <div style="grid-column: 1/-1; text-align:center; padding: 3rem;">
                        <i class="fas fa-newspaper fa-3x" style="color: var(--text-muted); margin-bottom: 1rem;"></i>
                        <h4 style="color: var(--text-muted);">Live News Unavailable</h4>
                        <p style="color: var(--text-muted); font-size: 0.9rem;">
                            News API credentials not configured or service temporarily unavailable.<br>
                            To enable live news, add your News API key to the <code>.env</code> file:<br>
                            <code>NEWS_API_KEY=your_key_from_newsapi.org</code>
                        </p>
                        <div style="margin-top: 1rem; display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
                            <a href="https://newsapi.org" target="_blank" class="btn btn-primary btn-sm"><i class="fas fa-external-link-alt"></i> Get News API Key</a>
                            <button class="btn btn-outline btn-sm" onclick="fetchLiveNews()"><i class="fas fa-sync"></i> Retry</button>
                        </div>
                    </div>\`;
                return;
            }

            const categoryColors = {
                'Technology': 'badge-primary',
                'Artificial Intelligence': 'badge-danger',
                'Science': 'badge-success',
                'Education': 'badge-warning',
                'Cybersecurity': 'badge-primary',
                'General': 'badge-warning'
            };

            container.innerHTML = articles.map(article => {
                const colorClass = categoryColors[article.category] || 'badge-warning';
                const timeAgo = article.publishedAt ? new Date(article.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent';
                const imgHtml = article.imageUrl
                    ? \`<img src="\${article.imageUrl}" alt="" style="width:100%; height:160px; object-fit:cover;" onerror="this.style.display='none'; this.parentNode.style.background='linear-gradient(135deg, var(--primary-light), rgba(139,92,246,0.1))'; this.parentNode.innerHTML='<div style=\\"height:160px; display:flex; align-items:center; justify-content:center;\\"><i class=\\"fas fa-newspaper\\" style=\\"font-size:2.5rem; color:var(--primary); opacity:0.4;\\"></i></div>';">\`
                    : \`<div style="height: 120px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, var(--primary-light), rgba(139,92,246,0.1));"><i class="fas fa-newspaper fa-2x" style="color: var(--primary); opacity: 0.5;"></i></div>\`;

                return \`
                    <div class="card" style="margin-bottom:0; padding:0; overflow:hidden; display:flex; flex-direction:column;">
                        <div style="overflow:hidden; background: var(--bg-body);">\${imgHtml}</div>
                        <div style="padding: 1rem; display: flex; flex-direction: column; flex: 1;">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; gap: 0.5rem;">
                                <span class="badge \${colorClass}" style="font-size:0.7rem; white-space:nowrap;">\${article.category || 'General'}</span>
                                <small style="color: var(--text-muted); font-size: 0.72rem; white-space:nowrap;">\${timeAgo}</small>
                            </div>
                            <h4 style="font-size: 0.95rem; font-weight: 700; line-height: 1.4; margin-bottom: 0.5rem; color: var(--text-main);">\${escapeHtml(article.title || 'Untitled')}</h4>
                            <p style="font-size: 0.82rem; color: var(--text-muted); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; flex: 1; margin-bottom: 0.75rem;">
                                \${escapeHtml(article.summary || article.description || 'Click to read the full article.')}
                            </p>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--border);">
                                <small style="color: var(--text-muted); font-size: 0.72rem;">
                                    <i class="fas fa-rss" style="color: var(--success);"></i>
                                    \${escapeHtml(article.source || 'News Source')}
                                </small>
                                \${article.url ? \`<a href="\${article.url}" target="_blank" rel="noopener" class="btn btn-outline btn-sm" style="font-size:0.75rem; padding: 0.3rem 0.6rem;">Read Full <i class="fas fa-external-link-alt"></i></a>\` : ''}
                            </div>
                        </div>
                    </div>\`;
            }).join('');
        }

        function filterNewsGrid() {
            const q = (document.getElementById('newsSearchInput')?.value || '').toLowerCase().trim();
            const cat = document.getElementById('newsCategoryFilter')?.value || 'all';
            let filtered = AppNews.articles;
            if (cat !== 'all') filtered = filtered.filter(a => a.category === cat);
            if (q) filtered = filtered.filter(a =>
                (a.title &amp;&amp; a.title.toLowerCase().includes(q)) ||
                (a.summary &amp;&amp; a.summary.toLowerCase().includes(q)) ||
                (a.source &amp;&amp; a.source.toLowerCase().includes(q))
            );
            renderNewsGrid(filtered);
        }`
);

// ============================================================
// FIX 14: Notifications view improvements
// ============================================================
html = html.replace(
  `else if (viewId === 'newspapersView') loadNewspapersGrid();
            else if (viewId === 'receiptsView') loadReceiptsTable();
            else if (viewId === 'settingsView') loadSettings();`,
  `else if (viewId === 'newspapersView') loadNewspapersGrid();
            else if (viewId === 'receiptsView') loadReceiptsTable();
            else if (viewId === 'notificationsView') loadNotificationsView();
            else if (viewId === 'settingsView') loadSettings();`
);

// ============================================================
// FIX 15: CSS – Add ebook-card hover, fix overflow on main wrapper
// ============================================================
html = html.replace(
  `.main-wrapper {
            margin-left: 270px;
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 100vh;
            background-color: var(--bg-body);
            transition: var(--transition);
        }`,
  `.main-wrapper {
            margin-left: 270px;
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 100vh;
            max-width: calc(100vw - 270px);
            overflow-x: hidden;
            background-color: var(--bg-body);
            transition: var(--transition);
        }

        .content-area {
            min-width: 0;
            overflow-x: hidden;
        }

        .ebook-card {
            transition: transform 0.2s, box-shadow 0.2s;
        }

        .ebook-card:hover {
            transform: translateY(-4px);
            box-shadow: var(--shadow);
        }

        /* Responsive Tables fix */
        .table-responsive {
            width: 100%;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
        }

        .modern-table {
            min-width: 600px;
        }`
);

// Save
fs.writeFileSync(path.join(__dirname, '..', 'public', 'index.html'), html, 'utf8');

const finalHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
console.log('✅ Patch complete! Final size:', finalHtml.length, 'chars,', finalHtml.split('\n').length, 'lines');
