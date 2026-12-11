/**
 * Fix remaining patches that failed due to HTML entity mismatch.
 * Uses line-based replacement for reliability.
 */
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'index.html');
let lines = fs.readFileSync(filePath, 'utf8').split('\n');

console.log('Total lines:', lines.length);

let changes = 0;

// === FIX 1: Sidebar - Replace "Fines & Receipts" with separate Fines + Receipts nav items ===
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("switchNav('finesView')") && lines[i].includes('nav-link')) {
    // Found the fines nav-link line. Find the closing </div> and replace the block
    let blockEnd = i;
    while (blockEnd < lines.length && !lines[blockEnd].includes('</div>')) blockEnd++;
    // Check if next nav-link is usersView
    let userNavIdx = blockEnd + 1;
    while (userNavIdx < lines.length && lines[userNavIdx].trim() === '') userNavIdx++;
    
    if (lines[userNavIdx] && lines[userNavIdx].includes("usersView")) {
      // Replace the fines block with separated fines + receipts
      const indent = '                ';
      const newLines = [
        `${indent}<div class="nav-link" onclick="switchNav('finesView')">`,
        `${indent}    <i class="fas fa-indian-rupee-sign"></i>`,
        `${indent}    <span>Fines</span>`,
        `${indent}    <span class="badge badge-danger" id="sidebarFinesBadge">0</span>`,
        `${indent}</div>`,
        `${indent}<div class="nav-link" onclick="switchNav('receiptsView')">`,
        `${indent}    <i class="fas fa-receipt"></i>`,
        `${indent}    <span>Receipts</span>`,
        `${indent}    <span class="badge badge-success" id="sidebarReceiptsBadge">0</span>`,
        `${indent}</div>`,
      ];
      lines.splice(i, blockEnd - i + 1, ...newLines);
      console.log('✅ FIX 1: Sidebar Fines & Receipts separated');
      changes++;
      break;
    }
  }
}

// === FIX 2: Add Notifications nav item before Settings ===
let hasNotificationsNav = lines.some(l => l.includes("notificationsView") && l.includes("nav-link"));
if (!hasNotificationsNav) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("switchNav('settingsView')") && lines[i].includes('nav-link')) {
      const indent = '                ';
      const notifNav = [
        `${indent}<div class="nav-link" onclick="switchNav('notificationsView')">`,
        `${indent}    <i class="fas fa-bell"></i>`,
        `${indent}    <span>Notifications</span>`,
        `${indent}    <span class="badge badge-warning" id="sidebarAlertsBadge">0</span>`,
        `${indent}</div>`,
      ];
      lines.splice(i, 0, ...notifNav);
      console.log('✅ FIX 2: Notifications nav item added to sidebar');
      changes++;
      break;
    }
  }
}

// === FIX 3: Books Catalog title update ===
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('Books Inventory') && lines[i].includes('Management') && lines[i].includes('<h2>')) {
    lines[i] = lines[i].replace(/Books Inventory.*?Management/, 'Books Catalog \u2013 Physical Collection');
    // Also fix the subtitle on next line
    if (lines[i+1] && lines[i+1].includes('Complete repository')) {
      lines[i+1] = lines[i+1].replace(/Complete repository.*?textbooks/, 'Browse and manage 200 physical library books with availability, shelf location, and borrowing status');
    }
    console.log('✅ FIX 3: Books Catalog title updated');
    changes++;
    break;
  }
}

// === FIX 4: Replace books type filter dropdown with hidden input ===
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('booksTypeFilter') && lines[i].includes('<select')) {
    // Find closing </select> tag
    let endIdx = i;
    while (endIdx < lines.length && !lines[endIdx].includes('</select>')) endIdx++;
    if (lines[endIdx].includes('</select>')) {
      const indent = lines[i].match(/^(\s*)/)?.[1] || '';
      lines.splice(i, endIdx - i + 1, `${indent}<input type="hidden" id="booksTypeFilter" value="physical">`);
      console.log('✅ FIX 4: Books type filter replaced with hidden physical input');
      changes++;
      break;
    }
  }
}

// === FIX 5: Add Notifications View panel before Settings View ===
let hasNotificationsPanel = lines.some(l => l.includes('id="notificationsView"'));
if (!hasNotificationsPanel) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('id="settingsView"') && lines[i].includes('view-panel')) {
      const notificationsPanel = `
                <!-- ========================================== -->
                <!-- VIEW: NOTIFICATIONS CENTER -->
                <!-- ========================================== -->
                <div class="view-panel" id="notificationsView" style="display: none;">
                    <div class="page-header">
                        <div class="page-title">
                            <h2><i class="fas fa-bell" style="color: var(--warning);"></i> Notifications Center</h2>
                            <p>Due-soon reminders, overdue alerts, and system notifications</p>
                        </div>
                        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
                            <button class="btn btn-primary btn-sm" onclick="triggerDueSoonNotify()"><i class="fas fa-clock"></i> Notify Due Soon</button>
                            <button class="btn btn-danger btn-sm" onclick="triggerOverdueNotify()"><i class="fas fa-exclamation-triangle"></i> Notify Overdue</button>
                            <button class="btn btn-outline btn-sm" onclick="markAllNotificationsRead()"><i class="fas fa-check-double"></i> Mark All Read</button>
                        </div>
                    </div>

                    <!-- Summary Cards -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem;">
                        <div class="card" style="margin-bottom: 0; border-left: 4px solid var(--warning);">
                            <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">DUE SOON (3 DAYS)</div>
                            <div style="font-size: 2rem; font-weight: 800; color: var(--warning); margin-top: 0.2rem;" id="notifDueSoonCount">0</div>
                        </div>
                        <div class="card" style="margin-bottom: 0; border-left: 4px solid var(--danger);">
                            <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">OVERDUE BOOKS</div>
                            <div style="font-size: 2rem; font-weight: 800; color: var(--danger); margin-top: 0.2rem;" id="notifOverdueCount">0</div>
                        </div>
                        <div class="card" style="margin-bottom: 0; border-left: 4px solid var(--primary);">
                            <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">UNREAD ALERTS</div>
                            <div style="font-size: 2rem; font-weight: 800; color: var(--primary); margin-top: 0.2rem;" id="notifUnreadCount">0</div>
                        </div>
                    </div>

                    <!-- Due Soon Table -->
                    <div class="card">
                        <div class="card-header">
                            <div class="card-title"><i class="fas fa-clock" style="color: var(--warning);"></i> Books Due Soon (Within 3 Days)</div>
                        </div>
                        <div class="table-responsive">
                            <table class="modern-table">
                                <thead>
                                    <tr>
                                        <th>Book Title</th>
                                        <th>Borrower</th>
                                        <th>Phone</th>
                                        <th>Issue Date</th>
                                        <th>Due Date</th>
                                        <th>Days Left</th>
                                        <th style="text-align: right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="dueSoonTableBody">
                                    <tr><td colspan="7" style="text-align: center; padding: 1.5rem; color: var(--text-muted);">Loading...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Overdue Table -->
                    <div class="card">
                        <div class="card-header">
                            <div class="card-title"><i class="fas fa-exclamation-triangle" style="color: var(--danger);"></i> Overdue Books</div>
                        </div>
                        <div class="table-responsive">
                            <table class="modern-table">
                                <thead>
                                    <tr>
                                        <th>Book Title</th>
                                        <th>Borrower</th>
                                        <th>Phone</th>
                                        <th>Due Date</th>
                                        <th>Overdue Days</th>
                                        <th>Est. Fine</th>
                                        <th style="text-align: right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody id="overdueTableBody">
                                    <tr><td colspan="7" style="text-align: center; padding: 1.5rem; color: var(--text-muted);">Loading...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Recent Alerts History -->
                    <div class="card">
                        <div class="card-header">
                            <div class="card-title"><i class="fas fa-history" style="color: var(--accent);"></i> Recent Notification History</div>
                        </div>
                        <div id="notifHistoryList" style="max-height: 400px; overflow-y: auto;">
                            <p style="text-align: center; color: var(--text-muted); padding: 1.5rem;">Loading notification history...</p>
                        </div>
                    </div>
                </div>

`;
      lines.splice(i, 0, ...notificationsPanel.split('\n'));
      console.log('✅ FIX 5: Notifications view panel added');
      changes++;
      break;
    }
  }
}

// === FIX 6: Add loadNotificationsView function and helpers ===
let hasNotifFunction = lines.some(l => l.includes('function loadNotificationsView'));
if (!hasNotifFunction) {
  // Find a good insertion point - before the closing </script> tag
  for (let i = lines.length - 1; i > 0; i--) {
    if (lines[i].includes('</script>')) {
      const notifFunctions = `
        // ==================== NOTIFICATIONS CENTER ====================
        async function loadNotificationsView() {
            await Promise.all([loadDueSoonTable(), loadOverdueTable(), loadNotifHistory()]);
        }

        async function loadDueSoonTable() {
            const tbody = document.getElementById('dueSoonTableBody');
            if (!tbody) return;
            try {
                const res = await fetch('/api/notifications/due-soon?days=3');
                const result = await res.json();
                if (document.getElementById('notifDueSoonCount')) {
                    document.getElementById('notifDueSoonCount').textContent = result.count || 0;
                }
                if (!result.data || result.data.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);"><i class="fas fa-check-circle" style="color:var(--success);"></i> No books due soon. All clear!</td></tr>';
                    return;
                }
                tbody.innerHTML = result.data.map(b => \`
                    <tr>
                        <td><strong>\${escapeHtml(b.bookTitle || '')}</strong></td>
                        <td>\${escapeHtml(b.borrowerName || '')}</td>
                        <td><small>\${b.borrowerPhone || ''}</small></td>
                        <td><small>\${b.issueDate || ''}</small></td>
                        <td><small>\${b.dueDate || ''}</small></td>
                        <td><span class="badge badge-warning">\${b.daysLeft} day(s)</span></td>
                        <td style="text-align:right;">
                            <button class="btn-icon wa" title="WhatsApp Reminder" onclick="sendWhatsAppMessage('\${b.borrowerPhone}', 'Dear \${escapeHtml(b.borrowerName)}, your book \\&quot;\${escapeHtml(b.bookTitle)}\\&quot; is due in \${b.daysLeft} day(s) on \${b.dueDate}. Please return or renew. - Arcadia Library')">
                                <i class="fab fa-whatsapp"></i>
                            </button>
                        </td>
                    </tr>
                \`).join('');
            } catch (e) { console.error('Due soon load error:', e); }
        }

        async function loadOverdueTable() {
            const tbody = document.getElementById('overdueTableBody');
            if (!tbody) return;
            try {
                const res = await fetch('/api/notifications/overdue');
                const result = await res.json();
                if (document.getElementById('notifOverdueCount')) {
                    document.getElementById('notifOverdueCount').textContent = result.count || 0;
                }
                if (!result.data || result.data.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);"><i class="fas fa-check-circle" style="color:var(--success);"></i> No overdue books!</td></tr>';
                    return;
                }
                tbody.innerHTML = result.data.map(b => \`
                    <tr>
                        <td><strong>\${escapeHtml(b.bookTitle || '')}</strong></td>
                        <td>\${escapeHtml(b.borrowerName || '')}</td>
                        <td><small>\${b.borrowerPhone || ''}</small></td>
                        <td><small>\${b.dueDate || ''}</small></td>
                        <td><span class="badge badge-danger">\${b.overdueDays} day(s)</span></td>
                        <td><strong style="color: var(--danger);">₹\${b.estimatedFine || 0}</strong></td>
                        <td style="text-align:right;">
                            <button class="btn-icon wa" title="WhatsApp Overdue Notice" onclick="sendWhatsAppMessage('\${b.borrowerPhone}', 'OVERDUE NOTICE: Dear \${escapeHtml(b.borrowerName)}, your book \\&quot;\${escapeHtml(b.bookTitle)}\\&quot; is \${b.overdueDays} day(s) overdue. Fine: ₹\${b.estimatedFine}. Please return immediately. - Arcadia Library')">
                                <i class="fab fa-whatsapp"></i>
                            </button>
                        </td>
                    </tr>
                \`).join('');
            } catch (e) { console.error('Overdue load error:', e); }
        }

        async function loadNotifHistory() {
            const container = document.getElementById('notifHistoryList');
            if (!container) return;
            try {
                const res = await fetch('/api/notifications?limit=30');
                const result = await res.json();
                if (document.getElementById('notifUnreadCount')) {
                    document.getElementById('notifUnreadCount').textContent = result.unreadCount || 0;
                }
                if (document.getElementById('sidebarAlertsBadge')) {
                    document.getElementById('sidebarAlertsBadge').textContent = result.unreadCount || 0;
                }
                if (!result.data || result.data.length === 0) {
                    container.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:1.5rem;">No notifications yet.</p>';
                    return;
                }
                container.innerHTML = result.data.slice(0, 30).map(a => {
                    const iconMap = { overdue: 'fa-exclamation-triangle', reminder: 'fa-clock', fine: 'fa-indian-rupee-sign', welcome: 'fa-user-plus', system: 'fa-cog' };
                    const colorMap = { overdue: 'var(--danger)', reminder: 'var(--warning)', fine: 'var(--accent)', welcome: 'var(--success)', system: 'var(--primary)' };
                    const icon = iconMap[a.type] || 'fa-bell';
                    const color = colorMap[a.type] || 'var(--primary)';
                    return \`
                        <div style="display:flex; gap:0.75rem; padding:0.75rem 1rem; border-bottom:1px solid var(--border); align-items:flex-start; opacity:\${a.read ? 0.65 : 1};">
                            <div style="width:36px; height:36px; border-radius:50%; background:\${color}20; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                                <i class="fas \${icon}" style="color:\${color}; font-size:0.85rem;"></i>
                            </div>
                            <div style="flex:1; min-width:0;">
                                <div style="font-weight:700; font-size:0.88rem; color:var(--text-main);">\${escapeHtml(a.title || '')}</div>
                                <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.15rem;">\${escapeHtml(a.message || '')}</div>
                                <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.25rem;">
                                    \${a.userName ? '<i class="fas fa-user" style="font-size:0.65rem;"></i> ' + escapeHtml(a.userName) + ' &middot; ' : ''}\${a.date || ''}
                                </div>
                            </div>
                            \${!a.read ? '<span class="badge badge-primary" style="font-size:0.65rem;">NEW</span>' : ''}
                        </div>
                    \`;
                }).join('');
            } catch (e) { console.error('Notification history error:', e); }
        }

        async function triggerDueSoonNotify() {
            try {
                const res = await fetch('/api/notifications/notify-due-soon', { method: 'POST' });
                const result = await res.json();
                showToast(result.message || 'Due-soon notifications sent', 'success');
                loadNotificationsView();
            } catch (e) { showToast('Failed to send due-soon notifications', 'error'); }
        }

        async function triggerOverdueNotify() {
            try {
                const res = await fetch('/api/notifications/notify-overdue', { method: 'POST' });
                const result = await res.json();
                showToast(result.message || 'Overdue notifications sent', 'success');
                loadNotificationsView();
            } catch (e) { showToast('Failed to send overdue notifications', 'error'); }
        }

        async function markAllNotificationsRead() {
            try {
                await fetch('/api/notifications/mark-all-read', { method: 'PUT' });
                showToast('All notifications marked as read', 'success');
                loadNotificationsView();
            } catch (e) {}
        }
`;
      lines.splice(i, 0, ...notifFunctions.split('\n'));
      console.log('✅ FIX 6: loadNotificationsView and notification functions added');
      changes++;
      break;
    }
  }
}

// === FIX 7: Fix bell button to go to notificationsView instead of whatsappView ===
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("switchNav('whatsappView')") && lines[i].includes('fa-bell') && lines[i].includes('View Alerts')) {
    lines[i] = lines[i].replace("switchNav('whatsappView')", "switchNav('notificationsView')");
    console.log('✅ FIX 7: Bell button now navigates to Notifications view');
    changes++;
    break;
  }
}

// === FIX 8: Ensure main-wrapper has max-width fix (may already exist from patch) ===
let hasMaxWidth = lines.some(l => l.includes('max-width: calc(100vw - 270px)'));
if (!hasMaxWidth) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('.main-wrapper {')) {
      // Find the closing brace
      let j = i + 1;
      while (j < lines.length && !lines[j].includes('}')) j++;
      // Insert max-width before the closing brace
      lines.splice(j, 0, '            max-width: calc(100vw - 270px);', '            overflow-x: hidden;');
      console.log('✅ FIX 8: main-wrapper max-width CSS added');
      changes++;
      break;
    }
  }
}

// Save
fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
console.log(`\n🎯 Applied ${changes} remaining fixes.`);
console.log('Final file size:', fs.readFileSync(filePath, 'utf8').length, 'chars');
