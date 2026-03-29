const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// State Management
let active_session = null;
// { lat, lon, professorName, subject, period, startedAt }

let present_students = [];
// [{ id, name, lat, lon, distance, status:'Present', timestamp }]

let cheater_students = [];
// [{ id, name, lat, lon, distance, status:'Cheater', timestamp }]

// Haversine formula
function getDistanceFromLatLonInMeters(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

// ─── Routes ──────────────────────────────────────────

// Start session
app.post('/api/session/start', (req, res) => {
    const { lat, lon, professorName, subject, period } = req.body;

    if (lat === undefined || lon === undefined) {
        return res.status(400).json({ error: 'Latitude and Longitude are required.' });
    }
    if (!professorName || !subject || !period) {
        return res.status(400).json({ error: 'Professor name, subject, and period are required.' });
    }

    active_session = {
        lat: parseFloat(lat),
        lon: parseFloat(lon),
        professorName,
        subject,
        period,
        startedAt: new Date().toISOString()
    };
    present_students = [];
    cheater_students = [];

    console.log(`Session started by ${professorName} | ${subject} | Period ${period}`);
    console.log(`  Location: ${active_session.lat}, ${active_session.lon}`);

    io.emit('session_started', {
        professorName: active_session.professorName,
        subject: active_session.subject,
        period: active_session.period
    });

    res.json({ success: true, message: 'Session started.', session: active_session });
});

// End session
app.post('/api/session/end', (req, res) => {
    if (!active_session) {
        return res.status(400).json({ error: 'No active session to end.' });
    }

    const summary = {
        professorName: active_session.professorName,
        subject: active_session.subject,
        period: active_session.period,
        presentCount: present_students.length,
        cheaterCount: cheater_students.length
    };

    active_session = null;
    io.emit('session_ended', summary);

    console.log('Session ended.');
    res.json({ success: true, message: 'Session ended.', summary });
});

// Verify student
app.post('/api/verify-student', (req, res) => {
    if (!active_session) {
        return res.status(400).json({ error: 'No active session. Professor has not started the session yet.' });
    }

    const { name, lat, lon } = req.body;

    if (!name || lat === undefined || lon === undefined) {
        return res.status(400).json({ error: 'Name, Latitude, and Longitude are required.' });
    }

    const studentLat = parseFloat(lat);
    const studentLon = parseFloat(lon);

    const distance = getDistanceFromLatLonInMeters(
        active_session.lat, active_session.lon,
        studentLat, studentLon
    );

    const isPresent = distance <= 20;

    const studentData = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
        name,
        lat: studentLat,
        lon: studentLon,
        distance: distance.toFixed(2),
        status: isPresent ? 'Present' : 'Cheater',
        timestamp: new Date().toISOString()
    };

    if (isPresent) {
        present_students.push(studentData);
        io.emit('student_verified', studentData);
    } else {
        cheater_students.push(studentData);
        io.emit('student_cheated', studentData);
    }

    res.json({
        success: true,
        student: studentData,
        professorLocation: { lat: active_session.lat, lon: active_session.lon },
        isPresent
    });
});

// Session status
app.get('/api/session/status', (req, res) => {
    res.json({
        active: !!active_session,
        session: active_session,
        presentCount: present_students.length,
        cheaterCount: cheater_students.length
    });
});

// Get present students
app.get('/api/session/students', (req, res) => {
    res.json({ students: present_students });
});

// Get cheaters
app.get('/api/session/cheaters', (req, res) => {
    res.json({ cheaters: cheater_students });
});

// ─── Socket.IO ───────────────────────────────────────

io.on('connection', (socket) => {
    console.log('Client connected.');

    socket.emit('initial_data', {
        present: present_students,
        cheaters: cheater_students,
        session: active_session
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected.');
    });
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});
