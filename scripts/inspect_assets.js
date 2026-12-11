const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');

// Search for image/pdf URL usage in frontend
const lines = html.split('\n');
console.log('--- Lines referencing uploads, pdf, or image in index.html ---');
lines.forEach((line, i) => {
  if (line.includes('/uploads') || line.includes('.image') || line.includes('.pdf') || line.includes('openPdf') || line.includes('downloadPdf')) {
    console.log(`L${i+1}: ${line.trim().slice(0, 120)}`);
  }
});
