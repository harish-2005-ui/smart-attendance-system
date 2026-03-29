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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

function redirectIfAuth() {
    const user = getUser();
    if (user && (window.location.pathname.endsWith('index.html') || window.location.pathname === '/')) {
        if (user.role === 'staff') window.location.href = '/dashboard-staff.html';
        if (user.role === 'student') {
            showAlert('You are logged in as a student. Scan a QR code to mark attendance!', 'success');
        }
    }
}

// Ensure protected pages have a token
if (!window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('scan.html') && window.location.pathname !== '/') {
    if (!getToken()) {
        window.location.href = '/';
    }
}

// --- Auth Page Logic ---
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
        formTitle.textContent = "Create Account";
        formSubtitle.textContent = "Join the Smart Attendance System";
        submitBtn.textContent = "Register";
        registerFields.classList.remove('hidden');
        switchText.textContent = "Already have an account? ";
        switchBtn.textContent = "Login";
    } else {
        formTitle.textContent = "Welcome Back";
        formSubtitle.textContent = "Login to access the Smart Attendance System";
        submitBtn.textContent = "Login";
        registerFields.classList.add('hidden');
        switchText.textContent = "Don't have an account? ";
        switchBtn.textContent = "Register";
    }
}

window.toggleRegisterNumber = function() {
    const role = document.getElementById('role').value;
    const regNoField = document.getElementById('regNoField');
    if (role === 'staff') {
        regNoField.classList.add('hidden');
    } else {
        regNoField.classList.remove('hidden');
    }
}

const authForm = document.getElementById('authForm');
if (authForm) {
    redirectIfAuth();
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            if (isRegisterMode) {
                const name = document.getElementById('name').value;
                const role = document.getElementById('role').value;
                const registerNumber = document.getElementById('registerNumber').value;
                
                const payload = { name, email, password, role };
                if (role === 'student') payload.registerNumber = registerNumber;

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
                
                if (data.role === 'staff') {
                    window.location.href = '/dashboard-staff.html';
                } else if (data.role === 'student') {
                    showAlert('Logged in successfully. Use your phone to scan a QR code!', 'success');
                }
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
            
            // Clear any existing interval
            if(window.timerInterval) clearInterval(window.timerInterval);

            window.timerInterval = setInterval(() => {
                const now = new Date().getTime();
                const distance = expiryTime - now;
                
                if (distance < 0) {
                    clearInterval(window.timerInterval);
                    timerSpan.textContent = "EXPIRED";
                    timerSpan.style.color = "var(--error-color)";
                    // Auto-refresh session list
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
        const res = await fetch(`${API_BASE}/attendance/records`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.message || 'Failed to fetch');
        
        tbody.innerHTML = '';
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No records found.</td></tr>';
            return;
        }

        data.forEach(record => {
            const tr = document.createElement('tr');
            let statusColor = record.status === 'Present' ? 'var(--success-color)' : 'var(--error-color)';

            tr.innerHTML = `
                <td>${record.studentId ? record.studentId.name : 'N/A'}</td>
                <td>${record.studentId ? record.studentId.registerNumber : 'N/A'}</td>
                <td style="color: ${statusColor}; font-weight: 500;">${record.status}</td>
                <td>${record.distance != null ? Math.round(record.distance) + 'm' : 'N/A'}</td>
                <td>${new Date(record.createdAt).toLocaleString()}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="color: var(--error-color);">${error.message}</td></tr>`;
    }
}

window.exportCSV = async function() {
    try {
        const res = await fetch(`${API_BASE}/attendance/export`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        if (!res.ok) throw new Error('Export failed');
        
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'attendance_records.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    } catch (error) {
        showAlert('Error exporting CSV', 'error');
    }
}

// --- Student Scan Page Logic ---
const locationStatus = document.getElementById('locationStatus');
const markAttendanceBtn = document.getElementById('markAttendanceBtn');
const loginRedirectBtn = document.getElementById('loginRedirectBtn');
let studentLoc = null;

if (window.location.pathname.endsWith('scan.html')) {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session');
    
    if (!sessionId) {
        document.getElementById('scanSubtitle').textContent = "Invalid QR code. No session ID provided in the URL.";
        if(locationStatus) locationStatus.classList.add('hidden');
    } else if (!getToken() || getUser()?.role !== 'student') {
        document.getElementById('scanSubtitle').textContent = "You must be logged in as a student to mark attendance.";
        if(locationStatus) locationStatus.classList.add('hidden');
        if(loginRedirectBtn) loginRedirectBtn.classList.remove('hidden');
    } else {
        // Fetch location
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
    }
}

window.markAttendance = async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session');
    
    if (!studentLoc || !sessionId) return;
    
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
        locationStatus.innerHTML = `<p style="color: var(--success-color); font-weight: bold; font-size: 1.2rem; margin-top: 1rem;">✅ Attendance securely recorded.</p>`;
        markAttendanceBtn.classList.add('hidden');
    } catch (error) {
        showAlert(error.message, 'error');
        markAttendanceBtn.disabled = false;
        markAttendanceBtn.textContent = 'Try Again';
    }
}
