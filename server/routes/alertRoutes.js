import { Router } from 'express';
import Alert from '../models/Alert.js';
import { runCardMonitor } from '../services/cardMonitor.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// GET /api/alerts — get all pending alerts + count
router.get('/', requireAdmin, async (req, res) => {
  try {
    const alerts = await Alert.find({ status: 'pending' }).sort({ checkedAt: -1 });
    res.json({ alerts, count: alerts.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/alerts/run — manually trigger a check
router.post('/run', requireAdmin, async (req, res) => {
  try {
    const detected = await runCardMonitor();
    res.json({ message: `Check complete. ${detected} change(s) detected.`, detected });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/alerts/:id — dismiss or mark applied
router.patch('/:id', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const alert = await Alert.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
