export function normalizeApiBase(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:3000/api';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

async function request(baseUrl, path, options = {}) {
  const url = `${normalizeApiBase(baseUrl)}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text };
    }
    if (!res.ok) {
      throw new Error(data.message || `Lỗi HTTP ${res.status}`);
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export const apiClient = {
  login: (baseUrl, username, password) =>
    request(baseUrl, '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  getApartments: (baseUrl) =>
    request(baseUrl, '/apartments'),
  setActiveHardwareApartment: (baseUrl, apartmentId) =>
    request(baseUrl, '/bms/active-apartment', {
      method: 'POST',
      body: JSON.stringify({ apartmentId }),
    }),
  getSensors: (baseUrl, apartmentId) =>
    request(baseUrl, `/sensors/${apartmentId}`),
  getDevices: (baseUrl, apartmentId) =>
    request(baseUrl, `/devices/${apartmentId}`),
  updateDevices: (baseUrl, apartmentId, payload) =>
    request(baseUrl, `/devices/${apartmentId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  triggerScene: (baseUrl, apartmentId, scene) =>
    request(baseUrl, `/scenes/${apartmentId}`, {
      method: 'POST',
      body: JSON.stringify({ scene }),
    }),
  getAccess: (baseUrl, apartmentId) =>
    request(baseUrl, `/access/${apartmentId}`),
  createPin: (baseUrl, apartmentId, guestName) =>
    request(baseUrl, `/access/pin/${apartmentId}`, {
      method: 'POST',
      body: JSON.stringify({ guestName, expiresMinutes: 60 }),
    }),
  verifyPin: (baseUrl, apartmentId, pin) =>
    request(baseUrl, '/access/verify-pin', {
      method: 'POST',
      body: JSON.stringify({ apartmentId, pin }),
    }),
  getParking: (baseUrl, apartmentId) =>
    request(baseUrl, `/parking?apartmentId=${encodeURIComponent(apartmentId)}`),
  plateCheckin: (baseUrl, apartmentId, plate) =>
    request(baseUrl, '/parking/plate-checkin', {
      method: 'POST',
      body: JSON.stringify({ apartmentId, plate }),
    }),
  getAlerts: (baseUrl, apartmentId) =>
    request(baseUrl, `/alerts/${apartmentId}`),
  clearAlerts: (baseUrl, apartmentId) =>
    request(baseUrl, `/alerts/${apartmentId}`, { method: 'DELETE' }),
  getBills: (baseUrl, apartmentId) =>
    request(baseUrl, `/bills/${apartmentId}`),
  payBills: (baseUrl, apartmentId, billId) =>
    request(baseUrl, `/bills/pay/${apartmentId}`, {
      method: 'POST',
      body: JSON.stringify(billId ? { billId } : {}),
    }),
  getRequests: (baseUrl, apartmentId) =>
    request(baseUrl, `/requests/${apartmentId}`),
  createRequest: (baseUrl, apartmentId, payload) =>
    request(baseUrl, `/requests/${apartmentId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

