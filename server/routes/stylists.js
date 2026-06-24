const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/stylists (Paginated with explicit column selections)
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    const queryText = `
      SELECT id, name, avatar, specialties, rating, tier, markup, working_hours_start, working_hours_end, buffer_minutes 
      FROM stylists 
      ORDER BY name ASC 
      LIMIT $1 OFFSET $2
    `;

    const { rows } = await db.query(queryText, [limit, offset]);
    
    // Total count for metadata
    const countResult = await db.query('SELECT COUNT(id) AS total FROM stylists');
    const totalCount = parseInt(countResult.rows[0].total);

    res.json({
      data: rows,
      pagination: {
        limit,
        offset,
        total: totalCount,
        hasMore: offset + rows.length < totalCount
      }
    });
  } catch (err) {
    console.error('Error fetching stylists:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
