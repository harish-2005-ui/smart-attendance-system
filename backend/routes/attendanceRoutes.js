const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const { protect, staffOnly } = require('../middleware/authMiddleware');
const calculateDistance = require('../utils/haversine');

// POST /api/attendance/mark
// Private (Student only)
router.post('/mark', protect, async (req, res) => {
    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({ message: 'Only students can mark attendance' });
        }

        const { sessionId, lat, lng } = req.body;

        const session = await Session.findById(sessionId);
        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        // Check expiry
        if (!session.isActive || new Date() > new Date(session.expiryTime)) {
            session.isActive = false;
            await session.save();
            return res.status(400).json({ message: 'Session has expired' });
        }

        // Calculate Distance
        const distance = calculateDistance(
            lat, lng, 
            session.classCoordinates.lat, session.classCoordinates.lng
        );

        let status = 'Present';
        if (distance > 20) {
            status = 'Invalid Location';
            return res.status(400).json({ message: `You are too far from the classroom (${Math.round(distance)}m). Distance must be <= 20m.` });
        }

        // Create Attendance Entry (relies on MongoDB unique index to prevent duplicates)
        try {
            const attendance = await Attendance.create({
                studentId: req.user.id,
                sessionId: session._id,
                studentLocation: { lat, lng },
                distance: distance,
                status: status
            });
            res.status(201).json({ message: 'Attendance marked successfully', distance, attendance });
        } catch (err) {
            if (err.code === 11000) { // Duplicate key error
                return res.status(400).json({ message: 'Attendance already marked for this session' });
            }
            throw err;
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error marking attendance' });
    }
});

// GET /api/attendance/records
// Private (Staff only)
router.get('/records', protect, staffOnly, async (req, res) => {
    try {
        const records = await Attendance.find()
            .populate('studentId', 'name registerNumber email')
            .populate('sessionId', 'createdAt expiryTime')
            .sort({ createdAt: -1 });
        res.json(records);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching records' });
    }
});

// GET /api/attendance/export
// Private (Staff only)
router.get('/export', protect, staffOnly, async (req, res) => {
    try {
        const records = await Attendance.find()
            .populate('studentId', 'name registerNumber email')
            .populate('sessionId', 'createdAt');
            
        // Construct CSV
        let csvContent = "Student Name,Register Number,Email,Status,Distance (m),Session Date,Marked At\n";
        
        records.forEach(record => {
            const studentName = record.studentId ? record.studentId.name : 'Unknown';
            const regNo = record.studentId ? record.studentId.registerNumber : 'Unknown';
            const email = record.studentId ? record.studentId.email : 'Unknown';
            const sessionDate = record.sessionId ? new Date(record.sessionId.createdAt).toLocaleString() : 'Unknown';
            const markedAt = new Date(record.createdAt).toLocaleString();
            
            // Escape quotes around fields
            csvContent += `"${studentName}","${regNo}","${email}","${record.status}","${Math.round(record.distance)}","${sessionDate}","${markedAt}"\n`;
        });
        
        res.header('Content-Type', 'text/csv');
        res.attachment('attendance_records.csv');
        return res.send(csvContent);
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error exporting records' });
    }
});

module.exports = router;
