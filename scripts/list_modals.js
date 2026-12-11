const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');

const modalMatches = html.match(/id="([^"]*Modal)"/g);
console.log('Modals in index.html:', modalMatches);
