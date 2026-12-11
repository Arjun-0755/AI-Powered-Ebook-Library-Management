// Simple smoke check: ensure API base URL is set
const url = process.env.VITE_API_BASE_URL || 'NOT_SET'
if (!url || url === 'NOT_SET') {
  console.error('VITE_API_BASE_URL is not set. Copy env.example to .env and edit it.')
  process.exit(1)
}
console.log('VITE_API_BASE_URL =', url)
console.log('Run commands:')
console.log('  npm install')
console.log('  copy env.example .env  (or set VITE_API_BASE_URL)')
console.log('  npm run dev')

