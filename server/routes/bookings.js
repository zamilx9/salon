const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/bookings (Paginated list utilizing a high-performance 3-way JOIN query)
router.get('/', async (req, res) => {
  try {
    const date = req.query.date; // YYYY-MM-DD
    const stylistId = req.query.stylist_id;
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    let queryText = `
      SELECT 
        b.id, b.client_name, b.client_phone, b.client_email, b.booking_date, 
        b.booking_time, b.end_time, b.deposit_paid, b.total_amount, b.status, b.notes, b.formula,
        s.name AS stylist_name, s.avatar AS stylist_avatar,
        sv.name AS service_name, sv.category AS service_category
      FROM bookings b
      JOIN stylists s ON b.stylist_id = s.id
      JOIN services sv ON b.service_id = sv.id
    `;
    
    const conditions = [];
    const params = [];

    if (date) {
      params.push(date);
      conditions.push(`b.booking_date = $${params.length}`);
    }

    if (stylistId) {
      params.push(stylistId);
      conditions.push(`b.stylist_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      queryText += ' WHERE ' + conditions.join(' AND ');
    }

    // Add pagination params
    params.push(limit, offset);
    queryText += ` ORDER BY b.booking_time ASC LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const { rows } = await db.query(queryText, params);

    // Fetch total count for pagination metadata
    let countQuery = 'SELECT COUNT(b.id) AS total FROM bookings b';
    if (conditions.length > 0) {
      countQuery += ' WHERE ' + conditions.join(' AND ');
    }
    const countParams = date || stylistId ? params.slice(0, params.length - 2) : [];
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
    console.error('Error fetching bookings:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/bookings (Create a new booking)
router.post('/', async (req, res) => {
  const {
    client_name, client_phone, client_email,
    service_id, stylist_id, booking_date, booking_time,
    deposit_paid, total_amount, notes
  } = req.body;

  if (!client_name || !client_phone || !client_email || !service_id || !stylist_id || !booking_date || !booking_time) {
    return res.status(400).json({ error: 'Missing required booking details' });
  }

  try {
    // 1. Fetch Service duration to calculate end time
    const serviceResult = await db.query('SELECT duration FROM services WHERE id = $1', [service_id]);
    if (serviceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    const duration = serviceResult.rows[0].duration;

    // Calculate end time
    const [hours, minutes] = booking_time.split(':').map(Number);
    const totalMins = hours * 60 + minutes + duration;
    const endHours = Math.floor(totalMins / 60).toString().padStart(2, '0');
    const endMins = (totalMins % 60).toString().padStart(2, '0');
    const end_time = `${endHours}:${endMins}:00`;

    // 2. Commit transaction
    const insertQuery = `
      INSERT INTO bookings (
        client_name, client_phone, client_email, service_id, stylist_id, 
        booking_date, booking_time, end_time, deposit_paid, total_amount, status, notes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'confirmed', $11)
      RETURNING id, client_name, booking_date, booking_time, end_time
    `;
    const insertParams = [
      client_name, client_phone, client_email, service_id, stylist_id,
      booking_date, booking_time, end_time, deposit_paid || 0, total_amount, notes
    ];

    const { rows } = await db.query(insertQuery, insertParams);
    res.status(201).json({ message: 'Booking created', booking: rows[0] });
  } catch (err) {
    console.error('Error creating booking:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/bookings/:id/status (Update booking status)
router.patch('/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'confirmed', 'checked_out', 'cancelled'

  if (!status) {
    return res.status(400).json({ error: 'Missing status payload' });
  }

  try {
    const queryText = 'UPDATE bookings SET status = $1 WHERE id = $2 RETURNING id, status';
    const { rows } = await db.query(queryText, [status, id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json({ message: 'Booking status updated', booking: rows[0] });
  } catch (err) {
    console.error('Error updating status:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/bookings/:id/formula (Log chemical formula in bookings and CRM history)
router.patch('/:id/formula', async (req, res) => {
  const { id } = req.params;
  const { formula } = req.body;

  if (!formula) {
    return res.status(400).json({ error: 'Missing formula text' });
  }

  try {
    // Begin query transaction
    const updateBookingQuery = 'UPDATE bookings SET formula = $1 WHERE id = $2 RETURNING client_name, client_phone, client_email, stylist_id, service_id';
    const { rows } = await db.query(updateBookingQuery, [formula, id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = rows[0];

    // Fetch stylist name & service name
    const stylistRes = await db.query('SELECT name FROM stylists WHERE id = $1', [booking.stylist_id]);
    const serviceRes = await db.query('SELECT name FROM services WHERE id = $1', [booking.service_id]);
    
    const stylistName = stylistRes.rows[0]?.name || 'Unknown Stylist';
    const serviceName = serviceRes.rows[0]?.name || 'Service';

    // Log chemical formula CRM record
    const insertCrmQuery = `
      INSERT INTO client_formulas (client_name, client_phone, client_email, service_name, formula_text, stylist_name)
      VALUES ($1, $2, $3, $4, $5, $6)
    `;
    await db.query(insertCrmQuery, [
      booking.client_name, booking.client_phone, booking.client_email, serviceName, formula, stylistName
    ]);

    res.json({ message: 'Formula logged successfully' });
  } catch (err) {
    console.error('Error logging chemical formula:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/bookings/:id/reschedule (Reschedule a booking)
router.patch('/:id/reschedule', async (req, res) => {
  const { id } = req.params;
  const { date, time } = req.body;

  if (!date || !time) {
    return res.status(400).json({ error: 'Missing date and time slot' });
  }

  try {
    // 1. Fetch current booking to get service duration & stylist details
    const bookingRes = await db.query('SELECT service_id, stylist_id FROM bookings WHERE id = $1', [id]);
    if (bookingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const { service_id, stylist_id } = bookingRes.rows[0];

    const serviceResult = await db.query('SELECT duration FROM services WHERE id = $1', [service_id]);
    const duration = serviceResult.rows[0].duration;

    // Calculate end time
    const [hours, minutes] = time.split(':').map(Number);
    const totalMins = hours * 60 + minutes + duration;
    const endHours = Math.floor(totalMins / 60).toString().padStart(2, '0');
    const endMins = (totalMins % 60).toString().padStart(2, '0');
    const end_time = `${endHours}:${endMins}:00`;

    // 2. Commit update
    const updateQuery = 'UPDATE bookings SET booking_date = $1, booking_time = $2, end_time = $3 WHERE id = $4 RETURNING id, booking_date, booking_time, end_time';
    const { rows } = await db.query(updateQuery, [date, time, end_time, id]);

    res.json({ message: 'Rescheduled successfully', booking: rows[0] });
  } catch (err) {
    console.error('Error rescheduling booking:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
