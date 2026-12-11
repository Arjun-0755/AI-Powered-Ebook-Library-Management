const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');

const lines = html.split('\n');
console.log('=== Nav items ===');
lines.forEach((l, i) => {
  if (l.includes('class="nav-item') || l.includes("data-view=") || l.includes('class="nav-link')) {
    console.log(`L${i+1}: ${l.trim()}`);
  }
});

console.log('=== Views (id="*View") ===');
lines.forEach((l, i) => {
  if (l.match(/id="[a-zA-Z0-9]+View"/)) {
    console.log(`L${i+1}: ${l.trim()}`);
  }
});
