const express = require('express');
const router = express.Router();
const Session = require('../models/Session');
const { protect, staffOnly } = require('../middleware/authMiddleware');
const QRCode = require('qrcode');

// POST /api/session/create
// Private (Staff only)
router.post('/create', protect, staffOnly, async (req, res) => {
    try {
        const { lat, lng, validityMinutes } = req.body;
        const minutes = validityMinutes || 5;

        // Create new session
        const session = await Session.create({
            staffId: req.user.id,
            classCoordinates: { lat, lng },
            expiryTime: new Date(Date.now() + minutes * 60000), // add minutes
            isActive: true
        });

        // URL format depends on frontend. Let's redirect them to scan.html with session ID.
        // req.get('host') is localhost:5000 in dev
        const scanUrl = `${req.protocol}://${req.get('host')}/scan.html?session=${session._id}`;
        
        const qrCodeDataUrl = await QRCode.toDataURL(scanUrl);

        res.status(201).json({
            sessionId: session._id,
            expiryTime: session.expiryTime,
            qrCodeUrl: qrCodeDataUrl
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error creating session' });
    }
});

// GET /api/session/active
// Private (Staff only)
router.get('/active', protect, staffOnly, async (req, res) => {
    try {
        const sessions = await Session.find({ staffId: req.user.id, isActive: true })
                                      .sort({ createdAt: -1 });
        res.json(sessions);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
