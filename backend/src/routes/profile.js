const express = require('express');
const jwt = require('jsonwebtoken');
const { getDbConnection } = require('../database');

const router = express.Router();

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = decoded;
    next();
  });
}

// GET /api/profile - Get user profile info
router.get('/', authenticateToken, (req, res) => {
  const db = getDbConnection();
  
  db.get(
    'SELECT id, username, email, height_cm, weight_kg, age, gender, created_at FROM users WHERE id = ?',
    [req.user.id],
    (err, user) => {
      db.close();
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user });
    }
  );
});

// PUT /api/profile - Update user profile
router.put('/', authenticateToken, (req, res) => {
  const { height_cm, weight_kg, age, gender } = req.body;
  const db = getDbConnection();
  
  db.run(
    `UPDATE users SET 
      height_cm = COALESCE(?, height_cm),
      weight_kg = COALESCE(?, weight_kg),
      age = COALESCE(?, age),
      gender = COALESCE(?, gender),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`,
    [height_cm, weight_kg, age, gender, req.user.id],
    function (err) {
      db.close();
      if (err) {
        console.error('Profile update error:', err.message);
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json({ message: 'Profile updated successfully' });
    }
  );
});

// POST /api/profile/metrics - Save a new metrics entry
router.post('/metrics', authenticateToken, (req, res) => {
  const {
    weight_kg,
    height_cm,
    body_fat_percent,
    chest_cm,
    waist_cm,
    hips_cm,
    biceps_cm,
    thighs_cm,
    notes,
  } = req.body;

  if (!weight_kg) {
    return res.status(400).json({ error: 'Weight is required' });
  }

  const db = getDbConnection();
  
  db.run(
    `INSERT INTO user_metrics (
      user_id, weight_kg, height_cm, body_fat_percent, 
      chest_cm, waist_cm, hips_cm, biceps_cm, thighs_cm, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      weight_kg,
      height_cm || null,
      body_fat_percent || null,
      chest_cm || null,
      waist_cm || null,
      hips_cm || null,
      biceps_cm || null,
      thighs_cm || null,
      notes || null,
    ],
    function (err) {
      db.close();
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({
        message: 'Metrics saved successfully',
        metrics_id: this.lastID,
      });
    }
  );
});

// GET /api/profile/metrics - Get all metrics history for user
router.get('/metrics', authenticateToken, (req, res) => {
  const db = getDbConnection();
  
  db.all(
    'SELECT * FROM user_metrics WHERE user_id = ? ORDER BY recorded_at DESC',
    [req.user.id],
    (err, metrics) => {
      db.close();
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ metrics });
    }
  );
});

// DELETE /api/profile/metrics/:id - Delete a specific metrics entry
router.delete('/metrics/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDbConnection();
  
  db.run(
    'DELETE FROM user_metrics WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    function (err) {
      db.close();
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Metrics entry not found' });
      }
      res.json({ message: 'Metrics entry deleted' });
    }
  );
});

module.exports = router;
