// Usage: npm run migrate
import { migrate } from './migrations/index.js';

try {
  const ran = await migrate();
  console.log(ran.length ? `Applied migrations: ${ran.join(', ')}` : 'Database is up to date');
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
}
process.exit();
