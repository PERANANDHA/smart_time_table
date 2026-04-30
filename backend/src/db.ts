import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// This pool is exported as default for the rest of the app
// IMPORTANT: must include `database` so queries resolve correctly
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'smart_timetable',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000
});

export const initDB = async () => {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'root'
    });

    const dbName = process.env.DB_NAME || 'smart_timetable';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.query(`USE \`${dbName}\``);

    // Drop old tables to ensure schema is fresh (dev mode)
    await connection.query(`DROP TABLE IF EXISTS TimeTable`);
    await connection.query(`DROP TABLE IF EXISTS Teachers`);
    await connection.query(`DROP TABLE IF EXISTS Subjects`);
    await connection.query(`DROP TABLE IF EXISTS Rooms`);

    // Teachers table - only name and dept (no email needed)
    await connection.query(`CREATE TABLE Teachers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        dept VARCHAR(100)
    )`);

    // Subjects table
    await connection.query(`CREATE TABLE Subjects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50),
        hoursPerWeek INT DEFAULT 4
    )`);

    // Rooms table
    await connection.query(`CREATE TABLE Rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        capacity INT DEFAULT 60
    )`);

    // TimeTable - increased timeSlot to VARCHAR(50) for full range strings
    await connection.query(`CREATE TABLE TimeTable (
        id INT AUTO_INCREMENT PRIMARY KEY,
        day VARCHAR(20) NOT NULL,
        timeSlot VARCHAR(50) NOT NULL,
        roomId INT,
        subjectId INT,
        teacherId INT,
        FOREIGN KEY(roomId) REFERENCES Rooms(id) ON DELETE CASCADE,
        FOREIGN KEY(subjectId) REFERENCES Subjects(id) ON DELETE CASCADE,
        FOREIGN KEY(teacherId) REFERENCES Teachers(id) ON DELETE CASCADE
    )`);

    console.log('Database initialized successfully.');
    await connection.end();
};

// Keep second pool for compatibility if anything imports db directly
const db = pool;

export default db;
