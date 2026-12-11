const fs = require('fs');
const path = require('path');

const fines = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'fines.json'), 'utf8'));
const paid = fines.filter(f => f.status === 'paid');

const methods = ['UPI / QR Code', 'Cash', 'Debit Card', 'Net Banking'];

const receipts = paid.map((f, idx) => {
  const receiptNum = f.receiptNumber || `REC-2026-${String(10000 + idx + 1)}`;
  f.receiptNumber = receiptNum; // ensure fine has receiptNumber

  return {
    id: idx + 1,
    receiptNumber: receiptNum,
    fineId: f.id,
    userId: f.userId,
    userName: f.userName,
    userPhone: f.userPhone,
    bookTitle: f.bookTitle,
    amount: f.amount,
    reason: f.reason,
    paymentMethod: methods[idx % methods.length],
    transactionId: `TXN-${Math.floor(100000000 + Math.random() * 900000000)}`,
    paidDate: f.paidDate || f.date || '2026-11-28',
    issuedBy: 'Arcadia Central Library Accounts Desk',
    status: 'completed',
    notes: 'Official fee clearance receipt for late return fine.'
  };
});

fs.writeFileSync(path.join(__dirname, '..', 'data', 'receipts.json'), JSON.stringify(receipts, null, 2), 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'data', 'fines.json'), JSON.stringify(fines, null, 2), 'utf8');

console.log(`✅ Generated ${receipts.length} formal receipts in data/receipts.json`);
