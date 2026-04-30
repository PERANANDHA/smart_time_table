// Seed script disabled - no default data should be pre-populated.
// The application requires users to manually add Teachers, Subjects and Rooms.
import { initDB } from './db';

const main = async () => {
    await initDB();
    console.log('Database initialized. No seed data inserted — please add data through the UI.');
    process.exit(0);
};

main().catch(err => { console.error(err); process.exit(1); });
