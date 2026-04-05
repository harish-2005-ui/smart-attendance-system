const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    rollNumber: {
        type: String,
        required: true
    },
    name: {
        type: String,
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
    },
    ipAddress: {
        type: String
    }
}, { timestamps: true });

// Prevent duplicate attendance for same student and session
attendanceSchema.index({ rollNumber: 1, sessionId: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
