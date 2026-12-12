import client from './client';

/** /api/auth: login and sign-up are public; me() needs a valid token. */
export const authApi = {
  login: (body) => client.post('/auth/login', body).then((r) => r.data),
  signup: (body) => client.post('/auth/signup', body).then((r) => r.data),
  me: () => client.get('/auth/me').then((r) => r.data),
};
