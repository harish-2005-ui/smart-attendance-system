const socket = io();

const btnVerify = document.getElementById('btn-verify');
const btnText = document.getElementById('btn-text');
const studentNameInput = document.getElementById('student-name');
const errorMsg = document.getElementById('error-msg');
const scanForm = document.getElementById('scan-form');
const resultView = document.getElementById('result-view');
const sessionEndedView = document.getElementById('session-ended-view');
const resultIcon = document.getElementById('result-icon');
const resultTitle = document.getElementById('result-title');
const resultStatusBadge = document.getElementById('result-status-badge');
const locStudent = document.getElementById('loc-student');
const locProf = document.getElementById('loc-prof');
const locDistance = document.getElementById('loc-distance');
const statusMsg = document.getElementById('status-msg');

// Check session status on load
fetch('/api/session/status')
    .then(r => r.json())
    .then(data => {
        if (!data.active) {
            btnVerify.disabled = true;
            btnText.textContent = 'No Active Session';
            showError('No active session. Wait for the professor to start.');
        }
    })
    .catch(() => showError('Network error.'));

// Listen for session end
socket.on('session_ended', () => {
    scanForm.style.display = 'none';
    resultView.classList.remove('active');
    sessionEndedView.classList.add('active');
    statusMsg.textContent = 'Session has ended';
});

// Verify button
btnVerify.addEventListener('click', () => {
    const name = studentNameInput.value.trim();
    if (!name) {
        showError('Please enter your full name.');
        studentNameInput.focus();
        return;
    }

    btnText.innerHTML = '<span class="loading-spinner"></span> Verifying…';
    btnVerify.disabled = true;
    errorMsg.style.display = 'none';

    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            verifyStudent(name, latitude, longitude);
        },
        (error) => {
            let msg = 'Location error.';
            if (error.code === 1) msg = 'Location access denied. Please allow location permissions.';
            else if (error.code === 2) msg = 'Location unavailable.';
            else if (error.code === 3) msg = 'Location request timed out.';
            showError(msg);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
});

function verifyStudent(name, lat, lon) {
    fetch('/api/verify-student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, lat, lon })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            showResult(data.student, data.professorLocation);
        } else {
            showError(data.error);
        }
    })
    .catch(() => showError('Network error while verifying.'));
}

function showResult(student, profLoc) {
    scanForm.style.display = 'none';
    resultView.classList.add('active');

    locStudent.textContent = `${student.lat.toFixed(6)}, ${student.lon.toFixed(6)}`;
    locProf.textContent = `${profLoc.lat.toFixed(6)}, ${profLoc.lon.toFixed(6)}`;
    locDistance.textContent = `${student.distance}m`;

    const badge = document.createElement('span');
    badge.className = `status-badge status-${student.status}`;
    badge.textContent = student.status === 'Present' ? '✓ Present' : '✗ Too Far';

    resultStatusBadge.innerHTML = '';
    resultStatusBadge.appendChild(badge);

    if (student.status === 'Present') {
        resultIcon.textContent = '✅';
        resultTitle.textContent = 'Attendance Marked!';
        resultTitle.style.color = 'var(--green)';
        statusMsg.textContent = 'Successfully verified';
    } else {
        resultIcon.textContent = '🚫';
        resultTitle.textContent = 'Outside Geofence';
        resultTitle.style.color = 'var(--red)';
        statusMsg.textContent = 'You are too far from the classroom';
    }
}

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';

    if (btnText.textContent !== 'No Active Session') {
        btnText.textContent = 'Verify Location';
        btnVerify.disabled = false;
    }
}
