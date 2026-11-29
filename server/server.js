import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import connectDB from './config/db.js';
import cardRoutes from './routes/cardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import defineRoutes from './routes/defineRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import { runCardMonitor } from './services/cardMonitor.js';
import cron from 'node-cron';
import errorHandler from './middleware/errorHandler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/cards', cardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/define', defineRoutes);
app.use('/api/alerts', alertRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Card Perks API is running' });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'production') {
  cron.schedule('0 2 * * 0', () => {
    console.log('[Cron] Running weekly card monitor...');
    runCardMonitor().catch(console.error);
  });
}

export default app;

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
