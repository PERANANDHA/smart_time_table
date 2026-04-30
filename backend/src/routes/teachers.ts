import { Router } from 'express';
import { getAll, create, remove } from '../controllers/baseController';

const router = Router();

router.get('/', getAll('Teachers'));
router.post('/', create('Teachers', ['name', 'dept']));
router.delete('/:id', remove('Teachers'));

export default router;
