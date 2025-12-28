import { Router } from 'express';
import { db } from '../db/index.js';
import { tags } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

// GET all tags
router.get('/', async (req, res) => {
  try {
    const allTags = await db.select().from(tags);
    res.json(allTags);
  } catch (error) {
    console.error('Error fetching tags:', error);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

// GET tags by video ID
router.get('/video/:videoId', async (req, res) => {
  try {
    const videoId = parseInt(req.params.videoId);
    const videoTags = await db.select().from(tags).where(eq(tags.videoId, videoId));
    res.json(videoTags);
  } catch (error) {
    console.error('Error fetching video tags:', error);
    res.status(500).json({ error: 'Failed to fetch video tags' });
  }
});

// POST create new tag
router.post('/', async (req, res) => {
  try {
    const { playerId, videoId, timestamp, actionType, notes } = req.body;

    if (!playerId || !videoId || timestamp === undefined) {
      return res.status(400).json({
        error: 'Player ID, video ID, and timestamp are required'
      });
    }

    const result = await db.insert(tags).values({
      playerId,
      videoId,
      timestamp,
      actionType: actionType || null,
      notes: notes || null,
    }).returning();

    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating tag:', error);
    res.status(500).json({ error: 'Failed to create tag' });
  }
});

// PUT update tag
router.put('/:id', async (req, res) => {
  try {
    const tagId = parseInt(req.params.id);
    const { actionType, notes } = req.body;

    const result = await db.update(tags)
      .set({ actionType, notes })
      .where(eq(tags.id, tagId))
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    res.json(result[0]);
  } catch (error) {
    console.error('Error updating tag:', error);
    res.status(500).json({ error: 'Failed to update tag' });
  }
});

// DELETE tag
router.delete('/:id', async (req, res) => {
  try {
    const tagId = parseInt(req.params.id);
    await db.delete(tags).where(eq(tags.id, tagId));
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting tag:', error);
    res.status(500).json({ error: 'Failed to delete tag' });
  }
});

export default router;
