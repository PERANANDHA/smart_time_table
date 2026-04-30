import { Router } from 'express';
import { getAll, create, remove } from '../controllers/baseController';

const router = Router();

router.get('/', getAll('Rooms'));
router.post('/', create('Rooms', ['name', 'capacity']));
router.delete('/:id', remove('Rooms'));

export default router;
