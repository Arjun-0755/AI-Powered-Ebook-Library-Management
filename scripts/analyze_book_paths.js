const fs = require('fs');
const path = require('path');

const books = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'books.json'), 'utf8'));

console.log('Total books:', books.length);
const physical = books.filter(b => b.type === 'physical');
const ebooks = books.filter(b => b.type === 'ebook');

console.log(`Physical count: ${physical.length}, Ebooks count: ${ebooks.length}`);

const physicalWithImg = physical.filter(b => !!b.image);
const physicalWithPdf = physical.filter(b => !!b.pdf);
console.log(`Physical with image: ${physicalWithImg.length}, with pdf: ${physicalWithPdf.length}`);

const ebooksWithImg = ebooks.filter(b => !!b.image);
const ebooksWithPdf = ebooks.filter(b => !!b.pdf);
console.log(`Ebooks with image: ${ebooksWithImg.length}, with pdf: ${ebooksWithPdf.length}`);

// Check image paths
const imgDir = path.join(__dirname, '..', 'uploads', 'images');
const pdfDir = path.join(__dirname, '..', 'uploads', 'pdfs');

let validImgs = 0;
let invalidImgs = [];
ebooksWithImg.forEach(b => {
  const filePart = b.image.replace(/^images[\/\\]/, '');
  if (fs.existsSync(path.join(imgDir, filePart))) {
    validImgs++;
  } else {
    invalidImgs.push({ id: b.id, title: b.title, img: b.image, filePart });
  }
});
console.log(`Ebooks valid images on disk: ${validImgs}/${ebooksWithImg.length}`);
if (invalidImgs.length) console.log('Invalid image paths:', invalidImgs);

let validPdfs = 0;
let invalidPdfs = [];
ebooksWithPdf.forEach(b => {
  const filePart = path.basename(b.pdf);
  if (fs.existsSync(path.join(pdfDir, filePart))) {
    validPdfs++;
  } else {
    invalidPdfs.push({ id: b.id, title: b.title, pdf: b.pdf, filePart });
  }
});
console.log(`Ebooks valid PDFs on disk: ${validPdfs}/${ebooksWithPdf.length}`);
if (invalidPdfs.length) console.log('Invalid PDF paths:', invalidPdfs);
