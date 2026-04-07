import fs from 'fs';
import path from 'path';
import { LOCATIONS_FILE } from './scan-locations.js';

const backupPatterns = [
  /\.\d{4}\.rvt$/i,
  /\.\d{4}\.rfa$/i,
];

function scanDirectory(dirPath, results = []) {
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    console.warn(`Skipped (inaccessible): ${dirPath}`);
    return results;
  }

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      scanDirectory(fullPath, results);
    } else if (backupPatterns.some((p) => p.test(entry.name))) {
      results.push(fullPath);
    }
  }

  return results;
}

export function scanBackups() {
  if (!fs.existsSync(LOCATIONS_FILE)) {
    console.warn('No working locations found. The nightly scan has not run yet.');
    return [];
  }

  const locations = JSON.parse(fs.readFileSync(LOCATIONS_FILE, 'utf8'));

  if (locations.length === 0) {
    console.warn('Working locations list is empty. Waiting for nightly scan.');
    return [];
  }

  console.log(`Scanning ${locations.length} known Revit location(s) for backup files...`);
  return locations.flatMap((loc) => scanDirectory(loc));
}

export function deleteBackups(files) {
  if (files.length === 0) {
    console.log('No backup files to delete.');
    return;
  }

  let deleted = 0;
  let failed = 0;

  for (const file of files) {
    try {
      fs.unlinkSync(file);
      console.log(`Deleted: ${file}`);
      deleted++;
    } catch (err) {
      console.warn(`Failed to delete: ${file} — ${err.message}`);
      failed++;
    }
  }

  console.log(`\nDone. ${deleted} file(s) deleted, ${failed} failed.`);
}
