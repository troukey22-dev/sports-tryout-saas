import { Router } from 'express';
import { db } from '../db/index.js';
import { players, tags } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

// GET all players
router.get('/', async (req, res) => {
  try {
    const allPlayers = await db.select().from(players);
    res.json(allPlayers);
  } catch (error) {
    console.error('Error fetching players:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

// GET player by ID
router.get('/:id', async (req, res) => {
  try {
    const player = await db.select().from(players).where(eq(players.id, parseInt(req.params.id)));
    if (player.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }
    res.json(player[0]);
  } catch (error) {
    console.error('Error fetching player:', error);
    res.status(500).json({ error: 'Failed to fetch player' });
  }
});

// GET all tags for a specific player
router.get('/:id/tags', async (req, res) => {
  try {
    const playerId = parseInt(req.params.id);
    const playerTags = await db.select().from(tags).where(eq(tags.playerId, playerId));
    res.json(playerTags);
  } catch (error) {
    console.error('Error fetching player tags:', error);
    res.status(500).json({ error: 'Failed to fetch player tags' });
  }
});

// POST create new player
router.post('/', async (req, res) => {
  try {
    const { name, jerseyNumber, position } = req.body;

    if (!name || !jerseyNumber || !position) {
      return res.status(400).json({ error: 'Name, jersey number, and position are required' });
    }

    const result = await db.insert(players).values({
      name,
      jerseyNumber,
      position,
    }).returning();

    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating player:', error);
    res.status(500).json({ error: 'Failed to create player' });
  }
});

// PUT update player
router.put('/:id', async (req, res) => {
  try {
    const { name, jerseyNumber, position } = req.body;
    const playerId = parseInt(req.params.id);

    const result = await db.update(players)
      .set({ name, jerseyNumber, position })
      .where(eq(players.id, playerId))
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }

    res.json(result[0]);
  } catch (error) {
    console.error('Error updating player:', error);
    res.status(500).json({ error: 'Failed to update player' });
  }
});

// DELETE player
router.delete('/:id', async (req, res) => {
  try {
    const playerId = parseInt(req.params.id);
    await db.delete(players).where(eq(players.id, playerId));
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting player:', error);
    res.status(500).json({ error: 'Failed to delete player' });
  }
});

export default router;
