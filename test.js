import { scanBackups, deleteBackups } from './src/file-management/backups/clean-backups.js';

const files = scanBackups();

if (files.length === 0) {
  console.log('No backup files found.');
} else {
  console.log(`\nFound ${files.length} backup file(s):\n`);
  files.forEach((f) => console.log(f));
  console.log('');
  deleteBackups(files);
}
