import cron from 'node-cron';
import { updateWorkingLocations } from './file-management/backups/scan-locations.js';

// Runs at midnight NZ time (Pacific/Auckland handles both NZST and NZDT automatically)
cron.schedule('0 0 * * *', () => {
  updateWorkingLocations();
}, {
  timezone: 'Pacific/Auckland',
});

console.log('Scheduler started — nightly Revit location scan set for midnight NZ time.');
