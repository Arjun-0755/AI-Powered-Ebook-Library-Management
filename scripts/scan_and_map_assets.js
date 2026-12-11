const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const IMG_DIR = path.join(UPLOADS_DIR, 'images');
const PDF_DIR = path.join(UPLOADS_DIR, 'pdfs');

console.log('🔍 Starting Comprehensive Asset Scan & Mapping...');

// 1. Read files on disk
const availableImages = fs.existsSync(IMG_DIR) ? fs.readdirSync(IMG_DIR) : [];
const availablePdfs = fs.existsSync(PDF_DIR) ? fs.readdirSync(PDF_DIR) : [];

console.log(`📁 Disk Assets Found: ${availableImages.length} Images, ${availablePdfs.length} PDFs`);

// 2. Read database files
const books = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'books.json'), 'utf8'));
const domainPdfsData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'domain-pdfs.json'), 'utf8'));

// Extract all domain PDFs
const domainPdfSet = new Set();
function extractDomainPdfs(obj) {
  for (let k in obj) {
    if (typeof obj[k] === 'string') domainPdfSet.add(path.basename(obj[k]));
    else if (typeof obj[k] === 'object' && obj[k] !== null) extractDomainPdfs(obj[k]);
  }
}
extractDomainPdfs(domainPdfsData);

// 3. Helper normalizer
function cleanStr(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 4. Map images and PDFs to books
const matchedImages = new Set();
const matchedPdfs = new Set();
let physicalMatchedCount = 0;
let ebooksVerifiedCount = 0;

books.forEach(b => {
  const normTitle = cleanStr(b.title);

  // If E-Book, ensure correct image & pdf paths
  if (b.type === 'ebook') {
    // Check existing image
    if (b.image) {
      const imgBase = path.basename(b.image);
      if (availableImages.includes(imgBase)) {
        b.image = `images/${imgBase}`;
        matchedImages.add(imgBase);
      }
    }
    // If no image or image not found, try to find matching image by title
    if (!b.image || !matchedImages.has(path.basename(b.image))) {
      const foundImg = availableImages.find(img => {
        const normImg = cleanStr(img.replace(/\.[^.]+$/, '').replace(/book image/i, '').replace(/image/i, ''));
        return normImg && (normTitle.includes(normImg) || normImg.includes(normTitle));
      });
      if (foundImg) {
        b.image = `images/${foundImg}`;
        matchedImages.add(foundImg);
      }
    }

    // Check existing PDF
    if (b.pdf) {
      const pdfBase = path.basename(b.pdf);
      if (availablePdfs.includes(pdfBase)) {
        b.pdf = pdfBase;
        matchedPdfs.add(pdfBase);
      }
    }
    // If no pdf or not found, try to match by title
    if (!b.pdf || !matchedPdfs.has(b.pdf)) {
      const foundPdf = availablePdfs.find(pdf => {
        const normPdf = cleanStr(pdf.replace(/\.[^.]+$/, '').replace(/author/i, ''));
        return normPdf && (normTitle.includes(normPdf) || normPdf.includes(normTitle));
      });
      if (foundPdf) {
        b.pdf = foundPdf;
        matchedPdfs.add(foundPdf);
      }
    }

    ebooksVerifiedCount++;
  } else {
    // Physical book: check if there is a matching image on disk
    const foundImg = availableImages.find(img => {
      const normImg = cleanStr(img.replace(/\.[^.]+$/, '').replace(/book image/i, '').replace(/image/i, ''));
      return normImg && (normTitle.includes(normImg) || normImg.includes(normTitle));
    });
    if (foundImg) {
      b.image = `images/${foundImg}`;
      matchedImages.add(foundImg);
      physicalMatchedCount++;
    } else {
      b.image = null; // Clean null for fallback rendering
    }
    b.pdf = null; // Physical books don't have digital PDF copies
  }
});

// Save updated books.json
fs.writeFileSync(path.join(DATA_DIR, 'books.json'), JSON.stringify(books, null, 2), 'utf8');
console.log(`✅ books.json updated: ${ebooksVerifiedCount} E-Books verified, ${physicalMatchedCount} Physical books mapped to real images.`);

// 5. Build Unmatched Files Report
const unmatchedImages = availableImages.filter(img => !matchedImages.has(img));
const unmatchedPdfs = availablePdfs.filter(pdf => !matchedPdfs.has(pdf) && !domainPdfSet.has(pdf));

const report = {
  scanTimestamp: new Date().toISOString(),
  totalImagesOnDisk: availableImages.length,
  totalPdfsOnDisk: availablePdfs.length,
  matchedImagesCount: matchedImages.size,
  matchedPdfsInBooksCount: matchedPdfs.size,
  matchedPdfsInDomainRoadmapsCount: domainPdfSet.size,
  unmatchedImagesCount: unmatchedImages.length,
  unmatchedPdfsCount: unmatchedPdfs.length,
  matchedBooksBreakdown: {
    ebooksWithImageAndPdf: books.filter(b => b.type === 'ebook' && b.image && b.pdf).length,
    physicalBooksWithImage: books.filter(b => b.type === 'physical' && b.image).length,
    physicalBooksUsingCssFallback: books.filter(b => b.type === 'physical' && !b.image).length
  },
  unmatchedImagesList: unmatchedImages.map(img => ({
    filename: img,
    path: `uploads/images/${img}`,
    note: img.endsWith('.html') ? 'Roadmap HTML document' : 'Alternate or reserved cover asset'
  })),
  unmatchedPdfsList: unmatchedPdfs.map(pdf => ({
    filename: pdf,
    path: `uploads/pdfs/${pdf}`,
    note: 'Archived or extra textbook edition'
  }))
};

fs.writeFileSync(path.join(DATA_DIR, 'unmatched_files_report.json'), JSON.stringify(report, null, 2), 'utf8');
console.log('📊 Unmatched Files Report generated at data/unmatched_files_report.json');
console.log(`   - Unmatched Images: ${report.unmatchedImagesCount}`);
console.log(`   - Unmatched PDFs: ${report.unmatchedPdfsCount}`);
console.log(`   - Domain Roadmaps PDFs: ${report.matchedPdfsInDomainRoadmapsCount}`);
