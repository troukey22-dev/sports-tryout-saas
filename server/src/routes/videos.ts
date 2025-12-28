import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { db } from '../db/index.js';
import { videos, tags } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|mov|avi|wmv|flv|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = file.mimetype.startsWith('video/');

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  },
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  }
});

// GET all videos
router.get('/', async (req, res) => {
  try {
    const allVideos = await db.select().from(videos);
    res.json(allVideos);
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// GET video by ID
router.get('/:id', async (req, res) => {
  try {
    const video = await db.select().from(videos).where(eq(videos.id, parseInt(req.params.id)));
    if (video.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }
    res.json(video[0]);
  } catch (error) {
    console.error('Error fetching video:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// GET video file stream
router.get('/:id/stream', async (req, res) => {
  try {
    const video = await db.select().from(videos).where(eq(videos.id, parseInt(req.params.id)));
    if (video.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const videoPath = path.join('./uploads', video[0].filename);

    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ error: 'Video file not found' });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error('Error streaming video:', error);
    res.status(500).json({ error: 'Failed to stream video' });
  }
});

// POST upload new video
router.post('/', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const sportId = parseInt(req.body.sportId);
    if (!sportId) {
      return res.status(400).json({ error: 'Sport ID is required' });
    }

    const result = await db.insert(videos).values({
      filename: req.file.filename,
      originalName: req.file.originalname,
      sportId: sportId,
    }).returning();

    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error uploading video:', error);
    res.status(500).json({ error: 'Failed to upload video' });
  }
});

// DELETE video
router.delete('/:id', async (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = await db.select().from(videos).where(eq(videos.id, videoId));

    if (video.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Delete associated tags first
    await db.delete(tags).where(eq(tags.videoId, videoId));

    // Delete the physical file
    const videoPath = path.join('./uploads', video[0].filename);
    if (fs.existsSync(videoPath)) {
      fs.unlinkSync(videoPath);
    }

    // Delete database record
    await db.delete(videos).where(eq(videos.id, videoId));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

export default router;
