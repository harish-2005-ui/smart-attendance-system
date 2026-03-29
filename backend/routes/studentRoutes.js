const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const StudentList = require('../models/StudentList');

// POST /api/students/verify
router.post('/verify', async (req, res) => {
    try {
        const { rollNumber } = req.body;
        
        if (!rollNumber) {
            return res.status(400).json({ message: 'Roll number is required' });
        }
        
        const student = await StudentList.findOne({ rollNumber: rollNumber.toUpperCase().trim() });
        
        if (!student) {
            return res.status(404).json({ message: 'Roll number not found in official class list' });
        }

        // Generate a token so the student can securely mark attendance
        const token = jwt.sign(
            { rollNumber: student.rollNumber, name: student.name, role: 'student' },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        res.json({
            name: student.name,
            rollNumber: student.rollNumber,
            token
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error verifying student' });
    }
});

module.exports = router;
