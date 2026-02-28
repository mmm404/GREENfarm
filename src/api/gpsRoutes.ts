/**
 * GPS Data API Endpoints
 * 
 * These endpoints allow the firmware to send GPS and power consumption data
 * which is then stored and retrieved for visualization
 */

import { Router, Request, Response } from 'express';
import { validateToken } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

/**
 * POST /api/gps/track
 * 
 * Receives GPS data point from firmware
 * 
 * Request body:
 * {
 *   "bookingId": number,
 *   "farmerId": number,
 *   "toolId": number,
 *   "latitude": decimal,
 *   "longitude": decimal,
 *   "accuracy": number (meters, optional),
 *   "timestamp": ISO string,
 *   "gpsQuality": "2D" | "3D" | "unknown"
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": { id, bookingId, ... }
 * }
 */
router.post('/track', async (req: Request, res: Response) => {
  try {
    const { bookingId, farmerId, toolId, latitude, longitude, accuracy, timestamp, gpsQuality } = req.body;

    // Validate required fields
    if (!bookingId || !latitude || !longitude) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // Insert into GPS data table
    const query = `
      INSERT INTO gps_data (booking_id, farmer_id, latitude, longitude, accuracy, recorded_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const gpsRecord = await db.query(query, [
      bookingId,
      farmerId,
      parseFloat(latitude),
      parseFloat(longitude),
      accuracy ? parseFloat(accuracy) : null,
      timestamp || new Date(),
    ]);

    res.json({ success: true, data: gpsRecord.rows[0] });
  } catch (error) {
    console.error('GPS track error:', error);
    res.status(500).json({ success: false, error: 'Failed to track GPS' });
  }
});

/**
 * POST /api/power/log
 * 
 * Receives power consumption data from firmware
 * Can be called independently from GPS or together
 * 
 * Request body:
 * {
 *   "bookingId": number,
 *   "toolId": number,
 *   "powerConsumed": number (kW),
 *   "timestamp": ISO string,
 *   "voltage": number (optional),
 *   "current": number (optional)
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": { id, bookingId, ... }
 * }
 */
router.post('/log', async (req: Request, res: Response) => {
  try {
    const { bookingId, toolId, powerConsumed, timestamp } = req.body;

    if (!bookingId || powerConsumed === undefined) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const query = `
      INSERT INTO power_consumption_logs (booking_id, tool_id, power_consumed, recorded_at)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const powerRecord = await db.query(query, [bookingId, toolId, parseFloat(powerConsumed), timestamp || new Date()]);

    res.json({ success: true, data: powerRecord.rows[0] });
  } catch (error) {
    console.error('Power log error:', error);
    res.status(500).json({ success: false, error: 'Failed to log power' });
  }
});

/**
 * POST /api/gps/combined
 * 
 * Receives both GPS and power data together (recommended)
 * This is the main endpoint the firmware should use
 * 
 * Request body:
 * {
 *   "bookingId": number,
 *   "farmerId": number,
 *   "toolId": number,
 *   "latitude": decimal,
 *   "longitude": decimal,
 *   "power": number (kW),
 *   "accuracy": number (meters, optional),
 *   "timestamp": ISO string,
 *   "gpsQuality": "2D" | "3D" | "unknown"
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "gps": { id, bookingId, latitude, ... },
 *     "power": { id, bookingId, power, ... }
 *   }
 * }
 */
router.post('/combined', async (req: Request, res: Response) => {
  try {
    const { bookingId, farmerId, toolId, latitude, longitude, power, accuracy, timestamp, gpsQuality } = req.body;

    // Validate required fields
    if (!bookingId || !latitude || !longitude || power === undefined) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // Use transaction to insert both records
    await db.query('BEGIN');

    // Insert GPS data
    const gpsQuery = `
      INSERT INTO gps_data (booking_id, farmer_id, latitude, longitude, accuracy, recorded_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const gpsRecord = await db.query(gpsQuery, [
      bookingId,
      farmerId,
      parseFloat(latitude),
      parseFloat(longitude),
      accuracy ? parseFloat(accuracy) : null,
      timestamp || new Date(),
    ]);

    // Insert power data
    const powerQuery = `
      INSERT INTO power_consumption_logs (booking_id, tool_id, power_consumed, recorded_at)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const powerRecord = await db.query(powerQuery, [bookingId, toolId, parseFloat(power), timestamp || new Date()]);

    await db.query('COMMIT');

    res.json({
      success: true,
      data: {
        gps: gpsRecord.rows[0],
        power: powerRecord.rows[0],
      },
    });
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Combined track error:', error);
    res.status(500).json({ success: false, error: 'Failed to track GPS and power' });
  }
});

/**
 * GET /api/gps/booking/:bookingId
 * 
 * Get all GPS points for a booking with corresponding power data
 * Returns data in order by timestamp
 * 
 * Query params:
 * - limit: number (default 1000)
 * - offset: number (default 0)
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": [
 *     {
 *       "id": number,
 *       "latitude": decimal,
 *       "longitude": decimal,
 *       "power": number,
 *       "timestamp": ISO string,
 *       "accuracy": number
 *     }
 *   ]
 * }
 */
router.get('/booking/:bookingId', async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const limit = parseInt(req.query.limit as string) || 1000;
    const offset = parseInt(req.query.offset as string) || 0;

    // Get GPS data with matching power data
    const query = `
      SELECT 
        g.id,
        g.latitude,
        g.longitude,
        g.accuracy,
        g.recorded_at as timestamp,
        COALESCE(p.power_consumed, 0) as power
      FROM gps_data g
      LEFT JOIN power_consumption_logs p ON 
        g.booking_id = p.booking_id AND 
        ABS(EXTRACT(EPOCH FROM (g.recorded_at - p.recorded_at))) < 5
      WHERE g.booking_id = $1
      ORDER BY g.recorded_at ASC
      LIMIT $2 OFFSET $3
    `;

    const result = await db.query(query, [bookingId, limit, offset]);

    res.json({
      success: true,
      data: result.rows.map((row) => ({
        ...row,
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
        power: parseFloat(row.power),
        accuracy: row.accuracy ? parseFloat(row.accuracy) : null,
      })),
    });
  } catch (error) {
    console.error('Get GPS data error:', error);
    res.status(500).json({ success: false, error: 'Failed to get GPS data' });
  }
});

/**
 * GET /api/gps/tool/:toolId/latest
 * 
 * Get the latest GPS position for a tool
 * Useful for showing current location on dashboard
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "latitude": decimal,
 *     "longitude": decimal,
 *     "power": number,
 *     "timestamp": ISO string
 *   }
 * }
 */
router.get('/tool/:toolId/latest', async (req: Request, res: Response) => {
  try {
    const { toolId } = req.params;

    const query = `
      SELECT 
        g.latitude,
        g.longitude,
        g.recorded_at as timestamp,
        COALESCE(p.power_consumed, 0) as power,
        b.id as booking_id,
        b.farmer_id
      FROM gps_data g
      JOIN bookings b ON g.booking_id = b.id
      LEFT JOIN power_consumption_logs p ON 
        g.booking_id = p.booking_id AND 
        ABS(EXTRACT(EPOCH FROM (g.recorded_at - p.recorded_at))) < 5
      WHERE b.tool_id = $1 AND b.booking_status = 'active'
      ORDER BY g.recorded_at DESC
      LIMIT 1
    `;

    const result = await db.query(query, [toolId]);

    if (result.rows.length === 0) {
      return res.json({ success: true, data: null });
    }

    res.json({
      success: true,
      data: {
        ...result.rows[0],
        latitude: parseFloat(result.rows[0].latitude),
        longitude: parseFloat(result.rows[0].longitude),
        power: parseFloat(result.rows[0].power),
      },
    });
  } catch (error) {
    console.error('Get latest GPS error:', error);
    res.status(500).json({ success: false, error: 'Failed to get latest GPS' });
  }
});

/**
 * DELETE /api/gps/:id
 * 
 * Delete a specific GPS record (admin only)
 */
router.delete('/:id', validateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const query = 'DELETE FROM gps_data WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'GPS record not found' });
    }

    await logAudit(req.user.id, 'DELETE_GPS_DATA', 'gps_data', id);

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Delete GPS error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete GPS data' });
  }
});

export default router;
