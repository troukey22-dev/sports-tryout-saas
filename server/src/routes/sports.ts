import { Router } from 'express';
import { db } from '../db/index.js';
import { sports } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

// GET all sports
router.get('/', async (req, res) => {
  try {
    const allSports = await db.select().from(sports);
    // Parse JSON fields for easier frontend consumption
    const sportsWithParsed = allSports.map(sport => ({
      ...sport,
      positions: JSON.parse(sport.positions),
      actionTypes: JSON.parse(sport.actionTypes),
    }));
    res.json(sportsWithParsed);
  } catch (error) {
    console.error('Error fetching sports:', error);
    res.status(500).json({ error: 'Failed to fetch sports' });
  }
});

// GET sport by ID
router.get('/:id', async (req, res) => {
  try {
    const sport = await db.select().from(sports).where(eq(sports.id, parseInt(req.params.id)));
    if (sport.length === 0) {
      return res.status(404).json({ error: 'Sport not found' });
    }

    // Parse JSON fields
    const sportWithParsed = {
      ...sport[0],
      positions: JSON.parse(sport[0].positions),
      actionTypes: JSON.parse(sport[0].actionTypes),
    };

    res.json(sportWithParsed);
  } catch (error) {
    console.error('Error fetching sport:', error);
    res.status(500).json({ error: 'Failed to fetch sport' });
  }
});

export default router;
