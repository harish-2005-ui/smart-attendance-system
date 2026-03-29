const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    sessionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Session',
        required: true
    },
    studentLocation: {
        lat: { type: Number },
        lng: { type: Number }
    },
    distance: {
        type: Number // Distance in meters from class
    },
    status: {
        type: String,
        enum: ['Present', 'Invalid Location', 'Expired'],
        default: 'Present'
    }
}, { timestamps: true });

// Prevent duplicate attendance for same student and session
attendanceSchema.index({ studentId: 1, sessionId: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
