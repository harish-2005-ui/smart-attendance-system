const http = require('http');

async function testFlow() {
    console.log("1. Starting Professor Session at [40.7128, -74.0060] (New York City)");
    
    const profRes = await postData('/api/session/start', { 
        lat: 40.7128, 
        lon: -74.0060,
        professorName: "Dr. Smith",
        subject: "Computer Science",
        period: "1"
    });
    console.log("Professor Response:", profRes);
    
    // Test 1: Exact same location (0m)
    console.log("\n2. Student 1 Scanning at exact location [40.7128, -74.0060]");
    const s1Res = await postData('/api/verify-student', { name: "Alice", lat: 40.7128, lon: -74.0060 });
    console.log("Student 1 Response:", s1Res);

    // Test 2: Very close (approx 11 meters away)
    // 1 degree lat is ~111,000 meters. 10 meters is ~0.00009 degrees.
    console.log("\n3. Student 2 Scanning 10m away [40.71289, -74.0060]");
    const s2Res = await postData('/api/verify-student', { name: "Bob", lat: 40.71289, lon: -74.0060 });
    console.log("Student 2 Response:", s2Res);

    // Test 3: Too far (approx 111 meters away)
    console.log("\n4. Student 3 Scanning 111m away [40.7138, -74.0060]");
    const s3Res = await postData('/api/verify-student', { name: "Charlie", lat: 40.7138, lon: -74.0060 });
    console.log("Student 3 Response:", s3Res);
}

function postData(path, data) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify(data);
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': payload.length
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', d => body += d);
            res.on('end', () => resolve(JSON.parse(body)));
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

testFlow();
