import { Router } from 'express';
import { getAll, create, remove } from '../controllers/baseController';

const router = Router();

router.get('/', getAll('Subjects'));
router.post('/', create('Subjects', ['name', 'code', 'hoursPerWeek']));
router.delete('/:id', remove('Subjects'));

export default router;
