import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOCATIONS_FILE = path.join(__dirname, 'working-locations.json');
const INACCESSIBLE_FILE = path.join(__dirname, 'inaccessible-locations.json');

// Detects any Revit working file — used to map where Revit work is performed
const revitFilePattern = /\.(rvt|rte|rfa)$/i;

const allDrives = [
  'C:/',
  'G:/',
];

function scanDirectory(dirPath, foundLocations, inaccessible) {
  if (inaccessible.has(dirPath)) return;
  process.stdout.write(`\rScanning: ${dirPath.substring(0, 80).padEnd(80)}`);

  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    inaccessible.add(dirPath);
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      scanDirectory(fullPath, foundLocations, inaccessible);
    } else if (revitFilePattern.test(entry.name)) {
      foundLocations.add(path.dirname(fullPath));
    }
  }
}

// Runs full drive scan and updates working-locations.json with any new locations found
export function updateWorkingLocations() {
  console.log(`[${new Date().toISOString()}] Starting full drive scan...`);

  const readJson = (file) => {
    try {
      const content = fs.readFileSync(file, 'utf8').trim();
      return content ? JSON.parse(content) : [];
    } catch {
      return [];
    }
  };

  const existingLocations = fs.existsSync(LOCATIONS_FILE) ? readJson(LOCATIONS_FILE) : [];
  const existingInaccessible = fs.existsSync(INACCESSIBLE_FILE) ? readJson(INACCESSIBLE_FILE) : [];

  const foundLocations = new Set(existingLocations);
  const inaccessible = new Set(existingInaccessible);

  for (const drive of allDrives) {
    console.log(`Scanning ${drive}...`);
    scanDirectory(drive, foundLocations, inaccessible);
    console.log(`Done scanning ${drive} — ${foundLocations.size} location(s) found so far.`);
  }

  fs.writeFileSync(LOCATIONS_FILE, JSON.stringify([...foundLocations], null, 2));
  fs.writeFileSync(INACCESSIBLE_FILE, JSON.stringify([...inaccessible], null, 2));

  const newCount = foundLocations.size - existingLocations.length;
  const newInaccessible = inaccessible.size - existingInaccessible.length;
  console.log(`[${new Date().toISOString()}] Scan complete. ${newCount} new location(s) added. ${newInaccessible} new inaccessible path(s) recorded. Total locations: ${foundLocations.size}.`);

  return [...foundLocations];
}
