import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import teachersRouter from './routes/teachers';
import subjectsRouter from './routes/subjects';
import roomsRouter from './routes/rooms';
import generationRouter from './routes/generation';
import { initDB } from './db';

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'OK', time: new Date().toISOString() }));

app.use('/api/teachers', teachersRouter);
app.use('/api/subjects', subjectsRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/generate', generationRouter);

const PORT = process.env.PORT || 5000;

const start = async () => {
    try {
        await initDB();
        console.log('Database initialized.');
        app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
};

start();
