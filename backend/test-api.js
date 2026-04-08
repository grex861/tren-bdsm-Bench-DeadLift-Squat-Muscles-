const http = require('http');

const BASE_URL = 'http://localhost:5000';

function request(method, path, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting API Tests...\n');

  // Test 1: Health check
  console.log('1. Health Check');
  const health = await request('GET', '/api/health');
  console.log(`   Status: ${health.status}`, health.data);
  console.log('');

  // Test 2: Register user
  console.log('2. Register User');
  const reg = await request('POST', '/api/auth/register', {
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123',
  });
  console.log(`   Status: ${reg.status}`, reg.data);
  const token = reg.data.token;
  console.log('');

  // Test 3: Update Profile
  console.log('3. Update Profile');
  const profile = await request('PUT', '/api/profile', {
    height_cm: 180,
    weight_kg: 80,
    age: 25,
    gender: 'male',
  }, token);
  console.log(`   Status: ${profile.status}`, profile.data);
  console.log('');

  // Test 4: Save Metrics
  console.log('4. Save Metrics');
  const metrics = await request('POST', '/api/profile/metrics', {
    weight_kg: 80,
    body_fat_percent: 15,
    chest_cm: 100,
    waist_cm: 80,
    biceps_cm: 38,
  }, token);
  console.log(`   Status: ${metrics.status}`, metrics.data);
  console.log('');

  // Test 5: Get Metrics
  console.log('5. Get Metrics History');
  const getMetrics = await request('GET', '/api/profile/metrics', null, token);
  console.log(`   Status: ${getMetrics.status}`, getMetrics.data);
  console.log('');

  // Test 6: Chat (fallback mode)
  console.log('6. Chat AI (Fallback)');
  const chat = await request('POST', '/api/chat', {
    message: 'How much protein do I need?',
  });
  console.log(`   Status: ${chat.status}`, chat.data);
  console.log('');

  console.log('✅ All tests completed!');
}

// Add token to headers
function request(method, path, data, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

runTests().catch(console.error);
