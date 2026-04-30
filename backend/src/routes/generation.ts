import { Router } from 'express';
import db from '../db';
import { GeneticAlgorithm } from '../algorithm/genetic';
import { Teacher, Subject, Room } from '../algorithm/types';
import { RowDataPacket } from 'mysql2';

const router = Router();

// POST /api/generate - Run the genetic algorithm
router.post('/', async (req, res) => {
    try {
        const [teachersRows] = await db.query<RowDataPacket[]>('SELECT id, name FROM Teachers');
        const [subjectsRows] = await db.query<RowDataPacket[]>('SELECT id, name, hoursPerWeek FROM Subjects');
        const [roomsRows] = await db.query<RowDataPacket[]>('SELECT id, name FROM Rooms');

        const teachers = teachersRows as Teacher[];
        const subjects = subjectsRows as Subject[];
        const rooms = roomsRows as Room[];

        if (teachers.length === 0 || subjects.length === 0 || rooms.length === 0) {
            return res.status(400).json({
                error: "Add at least 1 Teacher, 1 Subject, and 1 Room first."
            });
        }

        const start = Date.now();
        const ga = new GeneticAlgorithm(teachers, subjects, rooms);
        const best = ga.run();
        const elapsed = ((Date.now() - start) / 1000).toFixed(2);

        // Clear old timetable
        await db.execute("DELETE FROM TimeTable");

        // BATCH INSERT — single query instead of one-by-one
        if (best.slots.length > 0) {
            const placeholders = best.slots.map(() => '(?,?,?,?,?)').join(',');
            const values: any[] = [];
            for (const s of best.slots) {
                values.push(s.day, s.timeSlot, s.roomId, s.subjectId, s.teacherId);
            }
            await db.execute(
                `INSERT INTO TimeTable (day, timeSlot, roomId, subjectId, teacherId) VALUES ${placeholders}`,
                values
            );
        }

        console.log(`Generated in ${elapsed}s | Fitness: ${best.fitness} | Slots: ${best.slots.length}`);
        res.json({
            message: "Timetable generated",
            fitness: best.fitness,
            slotsCount: best.slots.length,
            generationTime: `${elapsed}s`
        });
    } catch (err: any) {
        console.error("Generation error:", err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/generate/view
router.get('/view', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT tt.id, tt.day, tt.timeSlot, r.name as roomName, s.name as subjectName, t.name as teacherName
            FROM TimeTable tt
            JOIN Rooms r ON tt.roomId = r.id
            JOIN Subjects s ON tt.subjectId = s.id
            JOIN Teachers t ON tt.teacherId = t.id
            ORDER BY 
                FIELD(tt.day, 'Monday','Tuesday','Wednesday','Thursday','Friday'),
                FIELD(tt.timeSlot,
                    '09:00 AM - 09:50 AM',
                    '09:50 AM - 10:40 AM',
                    '10:50 AM - 11:40 AM',
                    '11:40 AM - 12:30 PM',
                    '01:30 PM - 02:20 PM',
                    '02:20 PM - 03:10 PM',
                    '03:10 PM - 04:00 PM'
                )
        `);
        res.json(rows);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/generate/clear
router.delete('/clear', async (req, res) => {
    try {
        await db.execute("DELETE FROM TimeTable");
        await db.execute("DELETE FROM Teachers");
        await db.execute("DELETE FROM Subjects");
        await db.execute("DELETE FROM Rooms");
        res.json({ message: "All data cleared" });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
