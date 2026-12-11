#!/usr/bin/env node
// ===================================================
// ARCADIA LIBRARY - AUTO INSTALLER + STARTER
// Just run: node START.js
// ===================================================
const fs = require('fs')
const { execSync, spawn } = require('child_process')

console.log(`
📚 Arcadia Library Setup`)
console.log('========================')

// 1. Check if dependencies are installed
if (!fs.existsSync('node_modules')) {
  console.log(`
📦 Installing dependencies...`)
  execSync('npm install express express-session multer', { stdio: 'inherit' })
}

// 2. Start the server
console.log(`
▶️  Starting server at http://localhost:5000`)
console.log('   Press Ctrl+C to stop')

const srv = spawn('node', ['server.js'], { stdio: 'inherit' })
srv.on('error', e => console.error('Error:', e.message))
