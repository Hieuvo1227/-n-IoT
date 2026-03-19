const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  const files = fs.readdirSync(dir);
  files.forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else {
      callback(path.join(dir, f));
    }
  });
}

let modifiedFiles = 0;

walkDir('./src', function(filePath) {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Apply exact mapping: replace font-black with font-bold font-sans
    content = content.replace(/\bfont-black\b/g, 'font-bold font-sans');

    // Replace tracking-tighter (squished text) with tracking-tight
    content = content.replace(/\btracking-tighter\b/g, 'tracking-tight');

    // Replace extreme tracking-[0.xem] with tracking-widest mostly IF it was paired with font-black but let's just leave tracking alone as it wasn't the main issue, the main issue was font weight and font family.

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      modifiedFiles++;
      console.log(`Updated: ${filePath}`);
    }
  }
});

console.log(`Typography standardization complete. Modified ${modifiedFiles} files.`);
