const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/services (Paginated with explicit column selections and category filters)
router.get('/', async (req, res) => {
  try {
    const category = req.query.category;
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    let queryText = 'SELECT id, name, category, price, duration, description FROM services';
    const params = [];

    if (category) {
      queryText += ' WHERE category = $1';
      params.push(category);
      
      // Pagination limits
      queryText += ` ORDER BY name ASC LIMIT $2 OFFSET $3`;
      params.push(limit, offset);
    } else {
      queryText += ` ORDER BY name ASC LIMIT $1 OFFSET $2`;
      params.push(limit, offset);
    }

    const { rows } = await db.query(queryText, params);
    
    // Also get total count for metadata headers
    const countResult = await db.query('SELECT COUNT(id) AS total FROM services' + (category ? ' WHERE category = $1' : ''), category ? [category] : []);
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
    console.error('Error fetching services:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
