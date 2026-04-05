const API_BASE = '/api';

// --- Global Utilities ---
function showAlert(message, type) {
    const alertBox = document.getElementById('alertBox');
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `alert alert-${type} fade-in`;
    alertBox.classList.remove('hidden');
    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 5000);
}

function getToken() {
    return localStorage.getItem('token');
}

function getUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

function logout() {
    const user = getUser();
    const isStudent = user && user.role === 'student';
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = isStudent ? '/student-auth.html' : '/professor-auth.html';
}

function redirectIfAuth() {
    const user = getUser();
    const path = window.location.pathname;
    
    if (user && (path.endsWith('index.html') || path === '/' || path.endsWith('professor-auth.html') || path.endsWith('student-auth.html'))) {
        if (user.role === 'staff') {
            window.location.href = '/dashboard-staff.html';
        } else if (user.role === 'student') {
            window.location.href = '/student-dashboard.html';
        }
    }
}

// Ensure protected pages have a token (staff only routes)
if (window.location.pathname.endsWith('dashboard-staff.html') || window.location.pathname.endsWith('records.html')) {
    if (!getToken() || getUser()?.role !== 'staff') {
        window.location.href = '/professor-auth.html';
    }
}
// Ensure protected pages have a token (student only routes)
if (window.location.pathname.endsWith('student-dashboard.html')) {
    if (!getToken() || getUser()?.role !== 'student') {
        window.location.href = '/student-auth.html';
    }
}

// --- Auth Page Logic (Staff Only) ---
let isRegisterMode = false;

window.toggleAuthMode = function() {
    isRegisterMode = !isRegisterMode;
    const formTitle = document.getElementById('formTitle');
    const formSubtitle = document.getElementById('formSubtitle');
    const submitBtn = document.getElementById('submitBtn');
    const registerFields = document.getElementById('registerFields');
    const switchText = document.getElementById('switchText');
    const switchBtn = document.getElementById('switchBtn');

    if (isRegisterMode) {
        formTitle.textContent = "Staff Registration";
        formSubtitle.textContent = "Create an account to manage classes";
        submitBtn.textContent = "Register";
        registerFields.classList.remove('hidden');
        switchText.textContent = "Already have an account? ";
        switchBtn.textContent = "Login";
    } else {
        formTitle.textContent = "Staff Login";
        formSubtitle.textContent = "Login to access the Staff Dashboard";
        submitBtn.textContent = "Login";
        registerFields.classList.add('hidden');
        switchText.textContent = "New Staff Member? ";
        switchBtn.textContent = "Register";
    }
}

const authForm = document.getElementById('authForm');
if (authForm) {
    redirectIfAuth();
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = 'staff'; // Hardcoded for this page!
        
        try {
            if (isRegisterMode) {
                const name = document.getElementById('name').value;
                const payload = { name, email, password, role };

                const res = await fetch(`${API_BASE}/auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message);
                
                showAlert('Registration successful! Please login.', 'success');
                toggleAuthMode();
            } else {
                const res = await fetch(`${API_BASE}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message);
                
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify({ id: data._id, name: data.name, role: data.role }));
                window.location.href = '/dashboard-staff.html';
            }
        } catch (error) {
            showAlert(error.message, 'error');
        }
    });
}

// --- Staff Dashboard Logic ---
const generateSessionBtn = document.getElementById('generateSessionBtn');
if (generateSessionBtn) {
    const user = getUser();
    if (user) document.getElementById('welcomeMsg').textContent = `Welcome, ${user.name}`;

    fetchActiveSession();

    generateSessionBtn.addEventListener('click', () => {
        const qrLoading = document.getElementById('qrLoading');
        qrLoading.classList.remove('hidden');
        
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                try {
                    const res = await fetch(`${API_BASE}/session/create`, {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${getToken()}`
                        },
                        body: JSON.stringify({ lat, lng, validityMinutes: 5 })
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.message);
                    
                    fetchActiveSession();
                    showAlert('Session generated successfully!', 'success');
                } catch (error) {
                    showAlert(error.message, 'error');
                } finally {
                    qrLoading.classList.add('hidden');
                }
            }, (error) => {
                qrLoading.classList.add('hidden');
                showAlert('Location access is required to target the class session.', 'error');
            }, { enableHighAccuracy: true });
        } else {
            qrLoading.classList.add('hidden');
            showAlert('Geolocation is not supported by your browser.', 'error');
        }
    });
}

async function fetchActiveSession() {
    const qrDisplay = document.getElementById('qrDisplay');
    const qrImg = document.getElementById('qrImg');
    const qrExpiryText = document.getElementById('qrExpiryText');
    const noSessionText = document.getElementById('noSessionText');
    const timerSpan = document.getElementById('timer');

    if (!qrDisplay) return; // if not on staff dashboard

    try {
        const res = await fetch(`${API_BASE}/session/active`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const sessions = await res.json();
        
        if (sessions.length > 0) {
            const activeSession = sessions[0];
            const url = `${window.location.origin}/scan.html?session=${activeSession._id}`;
            qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(url)}`;
            
            qrDisplay.classList.remove('hidden');
            qrExpiryText.classList.remove('hidden');
            noSessionText.classList.add('hidden');

            const expiryTime = new Date(activeSession.expiryTime).getTime();
            
            if(window.timerInterval) clearInterval(window.timerInterval);

            window.timerInterval = setInterval(() => {
                const now = new Date().getTime();
                const distance = expiryTime - now;
                
                if (distance < 0) {
                    clearInterval(window.timerInterval);
                    timerSpan.textContent = "EXPIRED";
                    timerSpan.style.color = "var(--error-color)";
                    fetchActiveSession();
                } else {
                    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((distance % (1000 * 60)) / 1000);
                    timerSpan.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
                }
            }, 1000);
        } else {
            qrDisplay.classList.add('hidden');
            qrExpiryText.classList.add('hidden');
            noSessionText.classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error fetching session', error);
    }
}

// --- Records Page Logic ---
const recordsTable = document.getElementById('recordsTable');
if (recordsTable) {
    loadRecords();
}

async function loadRecords() {
    const tbody = document.getElementById('recordsBody');
    try {
        const res = await fetch(`${API_BASE}/attendance/summary`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.message || 'Failed to fetch');
        
        tbody.innerHTML = '';
        if (!data.summary || data.summary.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No records found.</td></tr>';
            return;
        }

        const sessionDateTxt = document.getElementById('sessionDateTxt');
        if (sessionDateTxt && data.sessionCreatedAt) {
            sessionDateTxt.innerHTML = `Session Date: <span style="color: var(--accent-color);">${new Date(data.sessionCreatedAt).toLocaleString()}</span>`;
        }

        data.summary.forEach(record => {
            const tr = document.createElement('tr');
            let statusColor = record.status === 'Present' ? 'var(--success-color)' : 'var(--error-color)';
            if (record.status === 'Absent') statusColor = 'rgba(255,255,255,0.5)'; // grey out for absent
            
            tr.innerHTML = `
                <td>${record.name ? record.name : 'N/A'}</td>
                <td>${record.rollNumber ? record.rollNumber : 'N/A'}</td>
                <td style="color: ${statusColor}; font-weight: 500;">${record.status}</td>
                <td>${record.distance != null && record.distance !== 'N/A' ? Math.round(record.distance) + 'm' : '-'}</td>
                <td>${record.scannedAt ? new Date(record.scannedAt).toLocaleTimeString() : '-'}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="color: var(--error-color);">${error.message}</td></tr>`;
    }
}

window.exportCSV = async function() {
    // Optionally fetch active/latest session data directly
    try {
        const res = await fetch(`${API_BASE}/attendance/export`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        if (!res.ok) throw new Error('Export failed. Ensure a session exists.');
        
        const blob = await res.blob();
        if (blob.size === 0) {
            showAlert('No data to export', 'error');
            return;
        }
        
        // Extract filename from headers if possible
        let filename = 'Attendance_Report.csv';
        const disposition = res.headers.get('Content-Disposition');
        if (disposition && disposition.indexOf('attachment') !== -1) {
            const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
            const matches = filenameRegex.exec(disposition);
            if (matches != null && matches[1]) { 
                filename = matches[1].replace(/['"]/g, '');
            }
        }
        
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    } catch (error) {
        showAlert(error.message, 'error');
    }
}

// --- Student Scan Page Logic ---
let studentLoc = null;

if (window.location.pathname.endsWith('scan.html')) {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session');
    
    if (!sessionId) {
        document.getElementById('scanSubtitle').textContent = "Invalid QR code. No session ID provided in the URL.";
        const rs = document.getElementById('rollNumberSection');
        if(rs) rs.classList.add('hidden');
    }
}

window.verifyStudent = async function() {
    const rollNumber = document.getElementById('rollNumberInput').value.trim();
    if (!rollNumber) {
        showAlert('Please enter your Roll Number', 'error');
        return;
    }
    
    try {
        const res = await fetch(`${API_BASE}/students/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rollNumber })
        });
        
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        
        // Store the short-lived token to mark attendance
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({ name: data.name, rollNumber: data.rollNumber, role: 'student' }));
        
        // Proceed to UI
        document.getElementById('rollNumberSection').classList.add('hidden');
        document.getElementById('locationSection').classList.remove('hidden');
        document.getElementById('studentGreeting').textContent = `Welcome, ${data.name} (${data.rollNumber})!`;
        
        // Fetch Location directly
        const locationStatus = document.getElementById('locationStatus');
        const markAttendanceBtn = document.getElementById('markAttendanceBtn');

        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((position) => {
                studentLoc = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                locationStatus.innerHTML = `<p style="color: var(--success-color);">Location acquired. Ready to mark.</p>`;
                markAttendanceBtn.classList.remove('hidden');
            }, (error) => {
                locationStatus.innerHTML = `<p style="color: var(--error-color);">Error getting location. Please check browser permissions and ensure GPS is ON.</p>`;
            }, {
                enableHighAccuracy: true
            });
        } else {
            locationStatus.innerHTML = `<p style="color: var(--error-color);">Geolocation is not supported by your browser.</p>`;
        }
    } catch (error) {
        showAlert(error.message, 'error');
    }
}

window.markAttendance = async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session');
    
    if (!studentLoc || !sessionId) return;
    
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    markAttendanceBtn.disabled = true;
    markAttendanceBtn.textContent = 'Marking Check-In...';
    
    try {
        const res = await fetch(`${API_BASE}/attendance/mark`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`
            },
            body: JSON.stringify({
                sessionId,
                lat: studentLoc.lat,
                lng: studentLoc.lng
            })
        });
        
        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.message);
        }
        
        showAlert(`Attendance Marked! Distance: ${Math.round(data.distance)}m`, 'success');
        document.getElementById('locationStatus').innerHTML = `<p style="color: var(--success-color); font-weight: bold; font-size: 1.2rem; margin-top: 1rem;">✅ Attendance securely recorded.</p>`;
        markAttendanceBtn.classList.add('hidden');
    } catch (error) {
        showAlert(error.message, 'error');
        markAttendanceBtn.disabled = false;
        markAttendanceBtn.textContent = 'Try Again';
    }
}

// --- Student Login Logic ---
const studentAuthForm = document.getElementById('studentAuthForm');
if (studentAuthForm) {
    redirectIfAuth();
    studentAuthForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rollNumber = document.getElementById('studentRoll').value.trim();
        try {
            const res = await fetch(`${API_BASE}/students/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rollNumber })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify({ name: data.name, rollNumber: data.rollNumber, role: 'student' }));
            window.location.href = '/student-dashboard.html';
        } catch (error) {
            showAlert(error.message, 'error');
        }
    });
}

// --- Student Dashboard Logic ---
const studentRecordsTable = document.getElementById('studentRecordsTable');
if (studentRecordsTable) {
    const user = getUser();
    if (user) document.getElementById('welcomeMsgStudent').textContent = `Welcome, ${user.name} (${user.rollNumber})`;
    loadStudentRecords();
}

async function loadStudentRecords() {
    const tbody = document.getElementById('studentRecordsBody');
    try {
        const res = await fetch(`${API_BASE}/attendance/my-records`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.message || 'Failed to fetch');
        
        tbody.innerHTML = '';
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">No attendance records found.</td></tr>';
            return;
        }

        data.forEach(record => {
            const tr = document.createElement('tr');
            let statusColor = record.status === 'Present' ? 'var(--success-color)' : 'var(--error-color)';
            
            let sessionDate = "Unknown";
            if(record.sessionId && record.sessionId.createdAt) {
                sessionDate = new Date(record.sessionId.createdAt).toLocaleDateString();
            } else {
                sessionDate = new Date(record.createdAt).toLocaleDateString();
            }

            tr.innerHTML = `
                <td>${sessionDate}</td>
                <td style="color: ${statusColor}; font-weight: 500;">${record.status}</td>
                <td>${record.distance != null ? Math.round(record.distance) + 'm' : '-'}</td>
                <td>${new Date(record.createdAt).toLocaleTimeString()}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center" style="color: var(--error-color);">${error.message}</td></tr>`;
    }
}
