const socket = io();

// ─── DOM References ──────────────────────────────────
const viewSetup = document.getElementById('view-setup');
const viewLive = document.getElementById('view-live');
const sessionForm = document.getElementById('session-form');
const profNameInput = document.getElementById('prof-name');
const profSubjectSelect = document.getElementById('prof-subject');
const profPeriodSelect = document.getElementById('prof-period');
const btnStart = document.getElementById('btn-start');
const btnText = document.getElementById('btn-text');
const locationDisplay = document.getElementById('location-display');
const locText = document.getElementById('loc-text');
const errorMsg = document.getElementById('error-msg');
const liveIndicator = document.getElementById('live-indicator');
const metaProf = document.getElementById('meta-prof');
const metaSubject = document.getElementById('meta-subject');
const metaPeriod = document.getElementById('meta-period');
const statPresent = document.getElementById('stat-present');
const statCheaters = document.getElementById('stat-cheaters');
const studentList = document.getElementById('student-list');
const cheaterList = document.getElementById('cheater-list');
const btnEndSession = document.getElementById('btn-end-session');

let presentCount = 0;
let cheaterCount = 0;

// ─── Populate Faculty Dropdown ───────────────────────
function populateStaffList() {
    const staffList = document.getElementById('staff-list');
    staffList.innerHTML = '';
    TIMETABLE_DATA.staff.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.name;
        staffList.appendChild(opt);
    });
}

// ─── Populate Periods ────────────────────────────────
function populatePeriods() {
    TIMETABLE_DATA.periods.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.value;
        opt.textContent = `${p.label}  (${p.time})`;
        profPeriodSelect.appendChild(opt);
    });
}

// ─── Filter Subjects Based on Selected Faculty ──────
function updateSubjectsForStaff(staffName) {
    // Clear existing options
    profSubjectSelect.innerHTML = '<option value="" disabled selected>Choose subject</option>';

    // Find matching staff
    const staffEntry = TIMETABLE_DATA.staff.find(
        s => s.name.toLowerCase() === staffName.toLowerCase()
    );

    if (!staffEntry) return;

    staffEntry.subjects.forEach(sub => {
        const opt = document.createElement('option');
        opt.value = `${sub.code} – ${sub.title}`;
        opt.textContent = `${sub.code} – ${sub.title}`;
        profSubjectSelect.appendChild(opt);
    });

    // If only one subject, auto-select it
    if (staffEntry.subjects.length === 1) {
        profSubjectSelect.selectedIndex = 1;
    }
}

// Listen for faculty name changes
profNameInput.addEventListener('change', () => {
    updateSubjectsForStaff(profNameInput.value.trim());
});
profNameInput.addEventListener('input', () => {
    updateSubjectsForStaff(profNameInput.value.trim());
});

// Initialize dropdowns
populateStaffList();
populatePeriods();

// ─── Check Existing Session on Load ──────────────────
fetch('/api/session/status')
    .then(r => r.json())
    .then(data => {
        if (data.active && data.session) {
            activateLiveDashboard(data.session);
        }
    })
    .catch(() => {});

// ─── Form Submit → Get Location → Start Session ─────
sessionForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const professorName = profNameInput.value.trim();
    const subject = profSubjectSelect.value;
    const period = profPeriodSelect.value;

    if (!professorName) {
        showError('Please select a professor name.');
        return;
    }
    if (!subject) {
        showError('Please select a subject.');
        return;
    }
    if (!period) {
        showError('Please select a period.');
        return;
    }

    btnText.innerHTML = '<span class="loading-spinner"></span> Getting GPS location…';
    btnStart.disabled = true;
    errorMsg.style.display = 'none';

    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude, accuracy } = position.coords;

            locText.textContent = `${latitude.toFixed(6)}, ${longitude.toFixed(6)} (±${accuracy.toFixed(0)}m)`;
            locationDisplay.style.display = 'flex';

            fetch('/api/session/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    lat: latitude,
                    lon: longitude,
                    professorName,
                    subject,
                    period
                })
            })
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    activateLiveDashboard(data.session);
                } else {
                    showError(data.error);
                }
            })
            .catch(() => showError('Network error.'));
        },
        (error) => {
            let msg = 'Location error.';
            if (error.code === 1) msg = 'Location access denied. Please allow GPS permissions in your browser settings.';
            else if (error.code === 2) msg = 'GPS unavailable. Make sure location services are enabled on your device.';
            else if (error.code === 3) msg = 'GPS timed out. Please try again in an open area.';
            showError(msg);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
});

// ─── Activate Live Dashboard ─────────────────────────
function activateLiveDashboard(session) {
    viewSetup.classList.remove('active');
    viewLive.classList.add('active');
    liveIndicator.style.display = 'inline-flex';

    metaProf.textContent = session.professorName;
    metaSubject.textContent = session.subject;

    // Find period label from timetable data
    const periodEntry = TIMETABLE_DATA.periods.find(p => p.value === session.period);
    metaPeriod.textContent = periodEntry ? periodEntry.label : `Period ${session.period}`;

    // Generate QR pointing to student page
    const studentUrl = `${window.location.origin}/student.html`;
    document.getElementById('qrcode').innerHTML = '';
    new QRCode(document.getElementById('qrcode'), {
        text: studentUrl,
        width: 180,
        height: 180,
        colorDark: '#0d1117',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
    });
}

// ─── Tab Switching ───────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
});

// ─── End Session ─────────────────────────────────────
btnEndSession.addEventListener('click', () => {
    if (!confirm('End this session? Students will no longer be able to scan.')) return;

    fetch('/api/session/end', { method: 'POST' })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                resetToSetup();
            }
        })
        .catch(() => alert('Error ending session.'));
});

function resetToSetup() {
    viewLive.classList.remove('active');
    viewSetup.classList.add('active');
    liveIndicator.style.display = 'none';

    document.getElementById('qrcode').innerHTML = '';
    studentList.innerHTML = '<div class="list-empty">No students yet</div>';
    cheaterList.innerHTML = '<div class="list-empty">No flagged students</div>';
    statPresent.textContent = '0';
    statCheaters.textContent = '0';
    presentCount = 0;
    cheaterCount = 0;

    btnText.textContent = 'Start Session';
    btnStart.disabled = false;
    sessionForm.reset();
    locationDisplay.style.display = 'none';

    // Reset subject dropdown
    profSubjectSelect.innerHTML = '<option value="" disabled selected>Choose subject</option>';
}

// ─── Socket.IO Events ───────────────────────────────
socket.on('initial_data', (data) => {
    if (data.present && data.present.length > 0) {
        studentList.innerHTML = '';
        data.present.forEach(s => addRow(studentList, s, 'present'));
        presentCount = data.present.length;
        statPresent.textContent = presentCount;
    }
    if (data.cheaters && data.cheaters.length > 0) {
        cheaterList.innerHTML = '';
        data.cheaters.forEach(s => addRow(cheaterList, s, 'cheater'));
        cheaterCount = data.cheaters.length;
        statCheaters.textContent = cheaterCount;
    }
    if (data.session) {
        activateLiveDashboard(data.session);
    }
});

socket.on('student_verified', (student) => {
    clearEmpty(studentList);
    addRow(studentList, student, 'present');
    presentCount++;
    statPresent.textContent = presentCount;
});

socket.on('student_cheated', (student) => {
    clearEmpty(cheaterList);
    addRow(cheaterList, student, 'cheater');
    cheaterCount++;
    statCheaters.textContent = cheaterCount;
});

socket.on('session_ended', () => {
    resetToSetup();
});

// ─── Helpers ─────────────────────────────────────────
function clearEmpty(container) {
    const empty = container.querySelector('.list-empty');
    if (empty) empty.remove();
}

function addRow(container, student, type) {
    const row = document.createElement('div');
    row.className = `list-item ${type === 'cheater' ? 'cheater-row' : ''}`;

    const time = new Date(student.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    row.innerHTML = `
        <div class="student-name">${student.name}</div>
        <div class="student-dist">${student.distance}m</div>
        <div class="student-time">${time}</div>
    `;

    container.insertBefore(row, container.firstChild);
}

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
    btnText.textContent = 'Start Session';
    btnStart.disabled = false;
}
