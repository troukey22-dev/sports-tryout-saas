import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import playersRouter from './routes/players.js';
import videosRouter from './routes/videos.js';
import tagsRouter from './routes/tags.js';
import sportsRouter from './routes/sports.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/sports', sportsRouter);
app.use('/api/players', playersRouter);
app.use('/api/videos', videosRouter);
app.use('/api/tags', tagsRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  - GET/POST/PUT/DELETE /api/players`);
  console.log(`  - GET/POST/DELETE /api/videos`);
  console.log(`  - GET/POST/DELETE /api/tags`);
});
