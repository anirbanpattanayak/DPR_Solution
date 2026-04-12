import process from 'node:process';

const baseUrl = process.env.TEST_API_BASE_URL ?? 'http://127.0.0.1:3001/api';

async function main() {
  const email = `qa_${Date.now()}@example.com`;
  const password = 'StrongPass123';
  const name = 'QA Runner';

  const signupResponse = await fetch(`${baseUrl}/auth/signup`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify({ email, password, name })
  });

  if (!signupResponse.ok) {
    throw new Error(`Signup failed with ${signupResponse.status}`);
  }

  const signupBody = await signupResponse.json();
  if (!signupBody.accessToken || !signupBody.user?.email) {
    throw new Error('Signup response did not contain the expected token and user payload.');
  }

  const loginResponse = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });

  if (!loginResponse.ok) {
    throw new Error(`Login failed with ${loginResponse.status}`);
  }

  const loginBody = await loginResponse.json();
  if (!loginBody.accessToken) {
    throw new Error('Login response did not contain an access token.');
  }

  const meResponse = await fetch(`${baseUrl}/auth/me`, {
    headers: {
      authorization: `Bearer ${loginBody.accessToken}`
    }
  });

  if (!meResponse.ok) {
    throw new Error(`Profile lookup failed with ${meResponse.status}`);
  }

  const meBody = await meResponse.json();
  const returnedEmail = meBody.email ?? meBody.user?.email;

  if (returnedEmail !== email) {
    throw new Error('Profile response did not contain the expected user.');
  }

  console.log('Auth flow contract passed.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
