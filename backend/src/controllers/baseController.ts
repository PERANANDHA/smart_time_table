import { Request, Response } from 'express';
import db from '../db';
import { ResultSetHeader } from 'mysql2';

export const getAll = (table: string) => async (req: Request, res: Response) => {
    try {
        const [rows] = await db.query(`SELECT * FROM ${table}`);
        res.json(rows);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const create = (table: string, fields: string[]) => async (req: Request, res: Response) => {
    try {
        const placeholders = fields.map(() => '?').join(',');
        const sql = `INSERT INTO ${table} (${fields.join(',')}) VALUES (${placeholders})`;
        const params = fields.map(f => req.body[f] !== undefined ? req.body[f] : null);

        const [result] = await db.execute(sql, params);
        const insertId = (result as ResultSetHeader).insertId;
        res.json({ id: insertId, ...req.body });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const remove = (table: string) => async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await db.execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
        res.json({ message: 'Deleted successfully', id });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
