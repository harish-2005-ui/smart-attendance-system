const calculateDistance = require('./backend/utils/haversine');

console.log("--- Testing Haversine Distance ---");

// Point 1
const lat1 = 12.9715987;
const lon1 = 77.5945627;

// Point 2 (very close, under 20m)
const lat2 = 12.9716100;
const lon2 = 77.5945800;
const dist1 = calculateDistance(lat1, lon1, lat2, lon2);
console.log(`Test 1 (Close): ${dist1.toFixed(2)}m -> Expected < 20m. Result: ${dist1 <= 20 ? 'PASS' : 'FAIL'}`);

// Point 3 (further, approx 1km)
const lat3 = 12.9805987;
const lon3 = 77.5945627;
const dist2 = calculateDistance(lat1, lon1, lat3, lon3);
console.log(`Test 2 (Far): ${dist2.toFixed(2)}m -> Expected > 20m. Result: ${dist2 > 20 ? 'PASS' : 'FAIL'}`);
