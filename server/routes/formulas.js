const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/formulas (Searchable by client_name, with explicit select columns and limit/offset pagination)
router.get('/', async (req, res) => {
  try {
    const search = req.query.search || '';
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    let queryText = `
      SELECT id, client_name, client_phone, client_email, formula_date, service_name, formula_text, stylist_name 
      FROM client_formulas
    `;
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      queryText += ` WHERE client_name ILIKE $1`;
      
      queryText += ` ORDER BY formula_date DESC LIMIT $2 OFFSET $3`;
      params.push(limit, offset);
    } else {
      queryText += ` ORDER BY formula_date DESC LIMIT $1 OFFSET $2`;
      params.push(limit, offset);
    }

    const { rows } = await db.query(queryText, params);
    
    // Total count for metadata
    let countQuery = 'SELECT COUNT(id) AS total FROM client_formulas';
    if (search) {
      countQuery += ` WHERE client_name ILIKE $1`;
    }
    const countParams = search ? [`%${search}%`] : [];
    const countResult = await db.query(countQuery, countParams);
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
    console.error('Error fetching formulas:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/formulas (Create a direct chemical formula history entry)
router.post('/', async (req, res) => {
  const { client_name, client_phone, client_email, service_name, formula_text, stylist_name } = req.body;

  if (!client_name || !service_name || !formula_text || !stylist_name) {
    return res.status(400).json({ error: 'Missing required formula details' });
  }

  try {
    const queryText = `
      INSERT INTO client_formulas (client_name, client_phone, client_email, service_name, formula_text, stylist_name)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, client_name, formula_date
    `;
    const { rows } = await db.query(queryText, [
      client_name, client_phone || '+1 (555) 000-0000', client_email || 'client@example.com',
      service_name, formula_text, stylist_name
    ]);

    res.status(201).json({ message: 'Formula logged in CRM records', record: rows[0] });
  } catch (err) {
    console.error('Error creating formula CRM entry:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
