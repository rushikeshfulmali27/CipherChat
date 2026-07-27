import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
});

// Attach JWT token to every request automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses (expired/invalid token)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Only redirect if not already on auth pages
      if (
        !window.location.pathname.includes('/login') &&
        !window.location.pathname.includes('/register')
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ===== Auth Service =====
export const authService = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getProfile: () => API.get('/auth/me'),
};

// ===== Message Service =====
export const messageService = {
  send: (data) => API.post('/messages/send', data),
  getInbox: () => API.get('/messages/inbox'),
  getSent: () => API.get('/messages/sent'),
  decrypt: (id, password) => API.post(`/messages/decrypt/${id}`, { password }),
  verify: (id) => API.get(`/messages/verify/${id}`),
  deliver: () => API.post('/messages/deliver'),
  markRead: (id) => API.patch(`/messages/${id}/read`),
  getProof: (id) => API.get(`/messages/${id}/proof`),
  getExpiry: (id) => API.get(`/messages/${id}/expiry`),
};

// ===== Blockchain Service =====
export const blockchainService = {
  getChain: () => API.get('/blockchain/chain'),
  getBlock: (hash) => API.get(`/blockchain/block/${hash}`),
  validate: () => API.get('/blockchain/validate'),
};

// ===== Key Service =====
export const keyService = {
  getPublicKey: (userId) => API.get(`/keys/public/${userId}`),
  getUsers: () => API.get('/keys/users'),
  getKeyStatus: (userId) => API.get(`/keys/${userId}/status`),
  revokeKey: (reason) => API.post('/keys/revoke', { reason }),
  rotateKeys: (password) => API.post('/keys/rotate', { password }),
  getMyHistory: () => API.get('/keys/my/history'),
};

// ===== Verify Service =====
export const verifyService = {
  verify: (messageId) => API.post(`/verify/${messageId}`),
  verifyPublic: (messageId) => API.get(`/verify/${messageId}/public`),
};

// ===== Anonymous Service =====
export const anonymousService = {
  register: (secret) => API.post('/anonymous/register', { secret }),
  send: (data) => API.post('/anonymous/send', data),
  verifyProof: (data) => API.post('/anonymous/verify-proof', data),
};

// ===== Group Service =====
export const groupService = {
  createGroup: (data) => API.post('/groups/create', data),
  getMyGroups: () => API.get('/groups/my-groups'),
  getMembers: (groupId) => API.get(`/groups/${groupId}/members`),
  addMember: (groupId, data) => API.post(`/groups/${groupId}/add-member`, data),
  removeMember: (groupId, userId) => API.delete(`/groups/${groupId}/remove-member`, { data: { userId } }),
  sendGroupMessage: (groupId, data) => API.post(`/groups/${groupId}/send`, data),
  getGroupMessages: (groupId) => API.get(`/groups/${groupId}/messages`),
  decryptMessage: (groupId, msgId, password) => API.post(`/groups/${groupId}/decrypt/${msgId}`, { password }),
};

export default API;
