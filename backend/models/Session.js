const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    staffId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    classCoordinates: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true }
    },
    expiryTime: {
        type: Date,
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
