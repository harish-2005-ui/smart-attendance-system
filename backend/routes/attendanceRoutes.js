const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const { protect, staffOnly } = require('../middleware/authMiddleware');
const calculateDistance = require('../utils/haversine');
const StudentList = require('../models/StudentList');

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
        if (distance > 20) { // strict 20m as requested previously securely
            status = 'Invalid Location';
            return res.status(400).json({ message: `You are too far from the classroom (${Math.round(distance)}m). Distance must be <= 20m.` });
        }

        const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';

        // Check for same IP device restriction
        if (ipAddress !== 'unknown') {
            const existingSubmit = await Attendance.findOne({ sessionId: session._id, ipAddress: ipAddress });
            if (existingSubmit && existingSubmit.rollNumber !== req.user.rollNumber) {
                return res.status(400).json({ message: 'A device with this network connection has already marked attendance for another student.' });
            }
        }

        // Create Attendance Entry
        try {
            const attendance = await Attendance.create({
                rollNumber: req.user.rollNumber,
                name: req.user.name,
                sessionId: session._id,
                studentLocation: { lat, lng },
                distance: distance,
                status: status,
                ipAddress: ipAddress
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
            .populate('sessionId', 'createdAt expiryTime')
            .sort({ createdAt: -1 });
        res.json(records);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching records' });
    }
});

// GET /api/attendance/my-records
// Private (Student only)
router.get('/my-records', protect, async (req, res) => {
    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({ message: 'Only students can view their personal records' });
        }

        const records = await Attendance.find({ rollNumber: req.user.rollNumber })
            .populate('sessionId', 'createdAt')
            .sort({ createdAt: -1 });

        res.json(records);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching personal records' });
    }
});
// GET /api/attendance/summary
// Private (Staff only)
router.get('/summary', protect, staffOnly, async (req, res) => {
    try {
        const { sessionId } = req.query;
        let session;
        if (sessionId) {
            session = await Session.findById(sessionId);
        } else {
            session = await Session.findOne().sort({ createdAt: -1 }); // getting latest
        }
        
        if (!session) return res.status(404).json({ message: 'No session found' });

        const allStudents = await StudentList.find().sort({ rollNumber: 1 });
        const attendanceRecords = await Attendance.find({ sessionId: session._id });

        const attMap = {};
        attendanceRecords.forEach(r => attMap[r.rollNumber] = r);

        const summary = allStudents.map(student => {
            const record = attMap[student.rollNumber];
            return {
                rollNumber: student.rollNumber,
                name: student.name,
                status: record ? record.status : 'Absent',
                distance: record?.distance != null ? record.distance : null,
                scannedAt: record ? record.createdAt : null
            };
        });

        res.json({ sessionCreatedAt: session.createdAt, summary });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error fetching summary' });
    }
});


// GET /api/attendance/export
// Private (Staff only)
router.get('/export', protect, staffOnly, async (req, res) => {
    try {
        const { sessionId } = req.query;
        let session;
        if (sessionId) {
            session = await Session.findById(sessionId);
        } else {
            session = await Session.findOne().sort({ createdAt: -1 }); // getting latest
        }
        
        if (!session) return res.status(404).json({ message: 'No session found to export' });

        const allStudents = await StudentList.find().sort({ rollNumber: 1 });
        const attendanceRecords = await Attendance.find({ sessionId: session._id });

        // Map for quick lookup
        const attMap = {};
        attendanceRecords.forEach(r => attMap[r.rollNumber] = r);

        const sessionDate = new Date(session.createdAt).toLocaleDateString();
        const sessionTime = new Date(session.createdAt).toLocaleTimeString();
        
        // Single sheet detailing Date, Time, and Status for everyone
        let csvContent = `Class Attendance Report\nDate:,${sessionDate}\nTime:,${sessionTime}\n\n`;
        csvContent += "Roll Number,Student Name,Status,Distance (m),Scanned At\n";
        
        allStudents.forEach(student => {
            const record = attMap[student.rollNumber];
            let status = 'Absent';
            let distance = 'N/A';
            let scannedAt = 'N/A';
            
            if (record) {
                // If they created a record but failed the distance, it stays Invalid Location (Flagged)
                status = record.status; 
                distance = record.distance != null ? Math.round(record.distance) : 'N/A';
                scannedAt = new Date(record.createdAt).toLocaleTimeString();
            }

            csvContent += `"${student.rollNumber}","${student.name}","${status}","${distance}","${scannedAt}"\n`;
        });
        
        res.header('Content-Type', 'text/csv');
        res.attachment(`Attendance_${sessionDate.replace(/\//g, '-')}.csv`);
        return res.send(csvContent);
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error exporting records' });
    }
});

module.exports = router;
