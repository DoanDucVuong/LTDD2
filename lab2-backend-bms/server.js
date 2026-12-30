const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ================= DỮ LIỆU MẪU TRONG RAM =================
const users = {
  cudan1204: {
    username: 'cudan1204',
    password: '123456',
    fullName: 'Nguyễn Minh Hoàng',
    apartmentId: 'A-1204',
    floor: 12,
    parkingSlot: 'B1 - Ô P1204',
    licensePlate: '43A-567.89',
    phone: '0905123456'
  }
};

const sensorsByApartment = {
  'A-1204': {
    apartmentId: 'A-1204',
    temperature: 27.5,
    humidity: 62.0,
    gasPpm: 240,
    coPpm: 12,
    pm25: 22,
    waterLeakPercent: 5,
    lightPercent: 72,
    isDark: false,
    motionAlert: false,
    doorSensorOpen: false,
    parkingDistance: 145,
    parkingOccupied: false,
    electricityKwh: 142.5,
    waterM3: 18.2,
    gasAlert: false,
    tempAlert: false,
    airAlert: false,
    waterAlert: false,
    intruderAlert: false,
    rfidTapped: false,
    valveOpen: true,
    lastUpdated: new Date().toISOString()
  }
};

const devicesByApartment = {
  'A-1204': {
    livingRoomLight: false,
    bedroomLight: false,
    corridorLight: false,
    fanOn: false,
    manualAlarm: false,
    acOn: true,
    curtainOpen: true,
    doorUnlocked: false,
    barrierOpen: false,
    awayMode: false,
    autoCorridor: true,
    autoFan: true
  }
};

const alertsByApartment = {
  'A-1204': [
    {
      id: 'ALT-1001',
      apartmentId: 'A-1204',
      type: 'SYSTEM',
      severity: 'INFO',
      title: 'Khởi tạo hệ thống BMS',
      message: 'Căn hộ A-1204 (Tầng 12) đã kết nối trực tuyến tới Trung tâm BMS.',
      timestamp: new Date(Date.now() - 15 * 60000).toISOString()
    }
  ]
};

const accessLogsByApartment = {
  'A-1204': [
    {
      id: 'ACC-101',
      apartmentId: 'A-1204',
      method: 'FaceID Sảnh A',
      detail: 'Cư dân Nguyễn Minh Hoàng qua sảnh chính - Cấp quyền thang máy Tầng 12',
      status: 'SUCCESS',
      timestamp: new Date(Date.now() - 45 * 60000).toISOString()
    },
    {
      id: 'ACC-102',
      apartmentId: 'A-1204',
      method: 'LPR Bãi xe B1',
      detail: 'Nhận diện biển số 43A-567.89 vào hầm B1 - Ô P1204',
      status: 'SUCCESS',
      timestamp: new Date(Date.now() - 20 * 60000).toISOString()
    }
  ]
};

const pinsByApartment = {
  'A-1204': [
    {
      code: '681204',
      apartmentId: 'A-1204',
      guestName: 'Shipper Giao Hàng',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60 * 60000).toISOString(),
      used: false
    }
  ]
};

const billsByApartment = {
  'A-1204': [
    {
      id: 'BILL-2026-12-ELEC',
      apartmentId: 'A-1204',
      title: 'Tiền điện thông minh (Tháng 12)',
      category: 'ELECTRIC',
      usageText: '142.5 kWh × 2.800đ',
      amount: 399000,
      status: 'UNPAID',
      dueDate: '2026-12-15',
      paidAt: null
    },
    {
      id: 'BILL-2026-12-WATER',
      apartmentId: 'A-1204',
      title: 'Tiền nước sinh hoạt (Tháng 12)',
      category: 'WATER',
      usageText: '18.2 m³ × 12.000đ',
      amount: 218400,
      status: 'UNPAID',
      dueDate: '2026-12-15',
      paidAt: null
    },
    {
      id: 'BILL-2026-12-MGMT',
      apartmentId: 'A-1204',
      title: 'Phí quản lý & Gửi xe B1 (Ô P1204)',
      category: 'MANAGEMENT',
      usageText: '78m² + 1 Ô tô 43A-567.89',
      amount: 1450000,
      status: 'PAID',
      dueDate: '2026-12-10',
      paidAt: new Date(Date.now() - 86400000).toISOString()
    }
  ]
};

const requestsByApartment = {
  'A-1204': [
    {
      id: 'REQ-201',
      apartmentId: 'A-1204',
      title: 'Bảo dưỡng điều hòa phòng khách',
      category: 'HVAC',
      description: 'Đề nghị kỹ thuật kiểm tra vệ sinh lưới lọc dàn lạnh trước cuối tuần.',
      status: 'IN_PROGRESS',
      createdAt: new Date(Date.now() - 3 * 3600000).toISOString(),
      resolvedAt: null
    }
  ]
};

// Bản đồ các tầng cho BMS (Tầng 1 - 15)
const floorsMap = Array.from({ length: 15 }, (_, idx) => {
  const floor = idx + 1;
  return {
    floor,
    label: `Tầng ${floor}`,
    apartmentsCount: 8,
    fireAlarm: false,
    waterAlert: false,
    intruderAlert: false,
    powerActive: true,
    note: floor === 12 ? 'Có node IoT A-1204 trực tuyến' : 'Bình thường'
  };
});

// Bãi đỗ xe B1 & B2
const parkingState = {
  registeredPlates: [
    { plate: '43A-567.89', apartmentId: 'A-1204', slot: 'B1 - Ô P1204', owner: 'Nguyễn Minh Hoàng' },
    { plate: '43A-888.99', apartmentId: 'A-1201', slot: 'B1 - Ô P1201', owner: 'Trần Quốc Bảo' }
  ],
  zones: {
    B1: { name: 'Hầm B1 (Ô tô)', total: 40, baseOccupied: 27 },
    B2: { name: 'Hầm B2 (Xe máy & Dự phòng)', total: 80, baseOccupied: 52 }
  },
  recentPlateEvents: [
    {
      id: 'LPR-01',
      plate: '43A-567.89',
      apartmentId: 'A-1204',
      recognized: true,
      action: 'Mở Barie B1 (Ô P1204)',
      timestamp: new Date(Date.now() - 20 * 60000).toISOString()
    }
  ]
};

// Lưu token FCM theo từng căn hộ
const fcmTokensByApartment = {
  'A-1204': []
};

// Theo dõi cooldown chống spam cảnh báo giống nhau liên tục mỗi 3s
const alertCooldowns = {};
let lastRfidState = false;
let activeHardwareApartment = 'A-1204';

// ================= LƯU TRỮ FIREBASE REALTIME DB & FCM =================
let db = null;
let messaging = null;
let persistenceQueue = Promise.resolve();

const stateStores = {
  users,
  sensorsByApartment,
  devicesByApartment,
  alertsByApartment,
  accessLogsByApartment,
  pinsByApartment,
  billsByApartment,
  requestsByApartment,
  floorsMap,
  parkingState,
  fcmTokensByApartment,
  runtimeState: () => ({ lastRfidState, activeHardwareApartment })
};

function toArraySafe(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') return Object.values(val);
  return [];
}

function restoreState(storeName, value) {
  if (storeName === 'floorsMap') {
    const arr = toArraySafe(value);
    if (arr.length > 0) floorsMap.splice(0, floorsMap.length, ...arr);
    return;
  }
  if (storeName === 'runtimeState') {
    if (value && typeof value === 'object') {
      lastRfidState = Boolean(value.lastRfidState);
      activeHardwareApartment = value.activeHardwareApartment || 'A-1204';
    }
    return;
  }

  const target = stateStores[storeName];
  if (!target || typeof target === 'function' || !value || typeof value !== 'object') return;
  for (const key of Object.keys(target)) delete target[key];
  Object.assign(target, value);

  // Chuẩn hóa lại các mảng do Firebase Realtime Database có thể trả về dạng object hoặc bỏ qua mảng rỗng
  const arrayMapStores = [
    'alertsByApartment',
    'accessLogsByApartment',
    'pinsByApartment',
    'billsByApartment',
    'requestsByApartment',
    'fcmTokensByApartment'
  ];
  if (arrayMapStores.includes(storeName)) {
    for (const aptKey of Object.keys(target)) {
      target[aptKey] = toArraySafe(target[aptKey]);
    }
  }
  if (storeName === 'parkingState') {
    target.registeredPlates = toArraySafe(target.registeredPlates);
    target.recentPlateEvents = toArraySafe(target.recentPlateEvents);
  }
}

function persistState() {
  if (!db) return Promise.resolve();

  const write = persistenceQueue.catch(() => {}).then(async () => {
    const payload = {};
    for (const [storeName, store] of Object.entries(stateStores)) {
      payload[storeName] = typeof store === 'function' ? store() : store;
    }
    await db.ref('smartApartmentState').set(payload);
  });
  persistenceQueue = write;
  return write;
}

async function initializeFirebase() {
  try {
    let serviceAccount = null;
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      serviceAccount = require(process.env.GOOGLE_APPLICATION_CREDENTIALS);
    } else {
      const fs = require('fs');
      const localKeyCandidates = [
        './serviceAccountKey.json',
        './serviceAccountKey.json.json'
      ];
      const localKeyPath = localKeyCandidates.find((candidate) => fs.existsSync(candidate));
      if (localKeyPath) {
        serviceAccount = require(localKeyPath);
      }
    }

    if (!serviceAccount) {
      console.log('Chua cau hinh Firebase -> Dang chay che do luu RAM.');
      return;
    }

    const databaseURL =
      process.env.FIREBASE_DATABASE_URL ||
      'https://smart-apartment-iot-default-rtdb.asia-southeast1.firebasedatabase.app';

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL
      });
    }

    db = admin.database();
    messaging = admin.messaging();

    const snap = await db.ref('smartApartmentState').once('value');
    const saved = snap.val();
    if (saved && typeof saved === 'object') {
      for (const storeName of Object.keys(stateStores)) {
        if (saved[storeName] !== undefined) {
          restoreState(storeName, saved[storeName]);
        }
      }
      console.log('Da tai du lieu tu Firebase Realtime Database!');
    } else {
      await persistState();
      console.log('Da khoi tao du lieu mau len Firebase Realtime Database!');
    }
    console.log('Da ket noi Firebase Realtime Database & FCM thanh cong!');
  } catch (err) {
    console.log('Chua ket noi duoc Firebase -> Dang chay che do luu RAM:', err.message);
  }
}

async function sendPushNotification(apartmentId, title, body) {
  const tokens = toArraySafe(fcmTokensByApartment[apartmentId]);
  if (tokens.length === 0) return;

  const expoTokens = tokens.filter((token) =>
    /^(Expo|Exponent)PushToken\[/.test(token)
  );
  const fcmTokens = tokens.filter((token) => !expoTokens.includes(token));

  for (let index = 0; index < expoTokens.length; index += 100) {
    const messages = expoTokens.slice(index, index + 100).map((token) => ({
      to: token,
      sound: 'default',
      title,
      body,
      data: { apartmentId }
    }));
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(messages)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(`Expo Push Service returned HTTP ${response.status}`);
    }

    const tickets = Array.isArray(result.data) ? result.data : [result.data];
    for (const ticket of tickets) {
      if (ticket?.status === 'error') {
        console.error('Expo push delivery failed:', ticket.message || ticket.details?.error);
      }
    }
  }

  if (fcmTokens.length > 0) {
    if (!messaging) {
      console.error(`Cannot send ${fcmTokens.length} FCM push token(s): Firebase Messaging is unavailable.`);
    } else {
      const results = await Promise.allSettled(
        fcmTokens.map((token) =>
          messaging.send({
            token,
            notification: { title, body },
            data: { apartmentId }
          })
        )
      );
      for (const result of results) {
        if (result.status === 'rejected') {
          console.error('FCM push delivery failed:', result.reason?.message || result.reason);
        }
      }
    }
  }
}

app.use((req, res, next) => {
  if (!db || ['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.path === '/api/auth/login') {
    return next();
  }

  const sendJson = res.json.bind(res);
  res.json = (body) => {
    persistState()
      .catch((error) => console.error(`Firebase write failed for ${req.method} ${req.path}:`, error.message))
      .finally(() => {
        if (!res.headersSent) sendJson(body);
      });
    return res;
  };
  next();
});

function addAlertIfReady(apartmentId, type, severity, title, message, cooldownMs = 15000) {
  const key = `${apartmentId}:${type}`;
  const now = Date.now();
  if (alertCooldowns[key] && now - alertCooldowns[key] < cooldownMs) {
    return null;
  }
  alertCooldowns[key] = now;
  if (!Array.isArray(alertsByApartment[apartmentId])) alertsByApartment[apartmentId] = [];
  const item = {
    id: `ALT-${now}-${Math.floor(Math.random() * 1000)}`,
    apartmentId,
    type,
    severity,
    title,
    message,
    timestamp: new Date(now).toISOString()
  };
  alertsByApartment[apartmentId].unshift(item);
  if (alertsByApartment[apartmentId].length > 50) {
    alertsByApartment[apartmentId].pop();
  }

  if (severity === 'CRITICAL' || severity === 'WARNING') {
    sendPushNotification(apartmentId, title, message).catch((error) => {
      console.error(`Push delivery failed for ${apartmentId}:`, error.message);
    });
  }
  return item;
}

function addAccessLog(apartmentId, method, detail, status = 'SUCCESS') {
  if (!Array.isArray(accessLogsByApartment[apartmentId])) accessLogsByApartment[apartmentId] = [];
  const entry = {
    id: `ACC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    apartmentId,
    method,
    detail,
    status,
    timestamp: new Date().toISOString()
  };
  accessLogsByApartment[apartmentId].unshift(entry);
  if (accessLogsByApartment[apartmentId].length > 50) {
    accessLogsByApartment[apartmentId].pop();
  }
  return entry;
}

function parseFloorFromAptId(apartmentId) {
  const m = String(apartmentId || '').match(/(\d{1,2})\d{2}$/);
  if (m) {
    const f = parseInt(m[1], 10);
    if (f >= 1 && f <= 15) return f;
  }
  return 12;
}

function getDefaultApartmentForFloor(floor) {
  if (floor === 12) return 'A-1204';
  return `A-${String(floor).padStart(2, '0')}01`;
}

function ensureApartment(apartmentId) {
  const floor = parseFloorFromAptId(apartmentId);
  if (!sensorsByApartment[apartmentId]) {
    sensorsByApartment[apartmentId] = {
      ...sensorsByApartment['A-1204'],
      apartmentId,
      temperature: Number((26.0 + (floor % 5) * 0.4).toFixed(1)),
      humidity: 58 + (floor % 7),
      gasPpm: 110 + floor * 5,
      coPpm: 8 + (floor % 5),
      pm25: 15 + (floor % 8),
      waterLeakPercent: 0,
      lightPercent: 70 + (floor % 15),
      isDark: false,
      motionAlert: false,
      doorSensorOpen: false,
      parkingDistance: 180,
      parkingOccupied: floor % 2 === 0,
      electricityKwh: Number((95 + floor * 4.2).toFixed(2)),
      waterM3: Number((10 + floor * 0.6).toFixed(2)),
      gasAlert: false,
      tempAlert: false,
      airAlert: false,
      waterAlert: false,
      intruderAlert: false,
      rfidTapped: false,
      valveOpen: true,
      lastUpdated: new Date().toISOString()
    };
  }
  if (!devicesByApartment[apartmentId]) {
    devicesByApartment[apartmentId] = {
      livingRoomLight: false,
      bedroomLight: false,
      corridorLight: false,
      fanOn: false,
      manualAlarm: false,
      acOn: true,
      curtainOpen: true,
      doorUnlocked: false,
      barrierOpen: false,
      awayMode: false,
      autoCorridor: true,
      autoFan: true
    };
  }
  if (!Array.isArray(alertsByApartment[apartmentId])) alertsByApartment[apartmentId] = [];
  if (!Array.isArray(accessLogsByApartment[apartmentId])) {
    accessLogsByApartment[apartmentId] = [
      {
        id: `ACC-${floor}-INIT`,
        apartmentId,
        method: 'FaceID Sảnh A',
        detail: `Cấp quyền thang máy Tầng ${floor} - Căn hộ ${apartmentId}`,
        status: 'SUCCESS',
        timestamp: new Date(Date.now() - floor * 60000).toISOString()
      }
    ];
  }
  if (!Array.isArray(pinsByApartment[apartmentId])) pinsByApartment[apartmentId] = [];
  if (!Array.isArray(fcmTokensByApartment[apartmentId])) fcmTokensByApartment[apartmentId] = [];
  if (!Array.isArray(billsByApartment[apartmentId])) {
    const kwh = sensorsByApartment[apartmentId].electricityKwh;
    const m3 = sensorsByApartment[apartmentId].waterM3;
    billsByApartment[apartmentId] = [
      {
        id: `BILL-${apartmentId}-ELEC`,
        apartmentId,
        title: `Tiền điện căn hộ ${apartmentId} (Tháng 12)`,
        category: 'ELECTRIC',
        usageText: `${kwh.toFixed(1)} kWh × 2.800đ`,
        amount: Math.round(kwh * 2800),
        status: 'UNPAID',
        dueDate: '2026-12-15',
        paidAt: null
      },
      {
        id: `BILL-${apartmentId}-WATER`,
        apartmentId,
        title: `Tiền nước căn hộ ${apartmentId} (Tháng 12)`,
        category: 'WATER',
        usageText: `${m3.toFixed(2)} m³ × 12.000đ`,
        amount: Math.round(m3 * 12000),
        status: 'UNPAID',
        dueDate: '2026-12-15',
        paidAt: null
      }
    ];
  }
  if (!Array.isArray(requestsByApartment[apartmentId])) requestsByApartment[apartmentId] = [];
}

function getParkingInfoForApartment(apartmentId = 'A-1204') {
  if (apartmentId === 'A-1204') {
    return { slotCode: 'B1 - Ô P1204', plate: '43A-567.89' };
  }
  const floor = parseFloorFromAptId(apartmentId);
  const suffix = apartmentId.replace(/^A-/, '');
  const mid = 100 + floor * 37;
  const end = 10 + floor * 5;
  return {
    slotCode: `B1 - Ô P${suffix}`,
    plate: `43A-${mid}.${end}`
  };
}

function buildParkingSummary(apartmentId = 'A-1204') {
  const sensor = sensorsByApartment[apartmentId] || sensorsByApartment['A-1204'];
  const device = devicesByApartment[apartmentId] || devicesByApartment['A-1204'];
  const { slotCode, plate } = getParkingInfoForApartment(apartmentId);
  const slotOccupied = Boolean(sensor?.parkingOccupied);
  const b1Occupied = parkingState.zones.B1.baseOccupied + (slotOccupied ? 1 : 0);
  const b2Occupied = parkingState.zones.B2.baseOccupied;

  return {
    b1: {
      name: parkingState.zones.B1.name,
      total: parkingState.zones.B1.total,
      occupied: b1Occupied,
      available: Math.max(0, parkingState.zones.B1.total - b1Occupied)
    },
    b2: {
      name: parkingState.zones.B2.name,
      total: parkingState.zones.B2.total,
      occupied: b2Occupied,
      available: Math.max(0, parkingState.zones.B2.total - b2Occupied)
    },
    residentSlot: {
      slotCode,
      apartmentId,
      plate,
      occupied: slotOccupied,
      distanceCm: sensor?.parkingDistance ?? 145,
      barrierOpen: Boolean(device?.barrierOpen)
    },
    recentPlateEvents: parkingState.recentPlateEvents.slice(0, 10)
  };
}

// ================= ROUTES CƠ BẢN, AUTH & FCM =================
app.get('/', (req, res) => {
  res.json({
    status: 'ONLINE',
    firebaseConnected: Boolean(db),
    service: 'Smart Apartment IoT & BMS Backend API',
    version: '1.0.0',
    bmsDashboard: '/bms',
    defaultApartment: 'A-1204',
    timestamp: new Date().toISOString()
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = users[username];
  if (!user || user.password !== password) {
    return res.status(401).json({
      success: false,
      message: 'Sai tên đăng nhập hoặc mật khẩu!'
    });
  }
  const { password: _pwd, ...safeUser } = user;
  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    token: `bms-token-${user.apartmentId}-${Date.now()}`,
    user: safeUser
  });
});

function registerPushToken(req, res) {
  const { apartmentId } = req.params;
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  if (!token) {
    return res.status(400).json({ success: false, message: 'Thiếu push token.' });
  }

  ensureApartment(apartmentId);
  if (token && !fcmTokensByApartment[apartmentId].includes(token)) {
    fcmTokensByApartment[apartmentId].push(token);
  }
  res.json({
    success: true,
    apartmentId,
    totalTokens: fcmTokensByApartment[apartmentId].length
  });
}

app.post('/api/push/register/:apartmentId', registerPushToken);
app.post('/api/fcm/register/:apartmentId', registerPushToken);

// ================= SENSORS (ESP32 <-> CLOUD <-> APP) =================
app.post('/api/sensors', (req, res) => {
  const payload = req.body || {};
  const apartmentId = payload.apartmentId || 'A-1204';
  ensureApartment(apartmentId);

  if (payload.fromHardware && apartmentId !== activeHardwareApartment) {
    ensureApartment(activeHardwareApartment);
    return res.json({
      success: true,
      switched: true,
      apartmentId,
      activeHardwareApartment,
      activeDevices: devicesByApartment[activeHardwareApartment],
      activeSensors: sensorsByApartment[activeHardwareApartment]
    });
  }

  const prevSensor = sensorsByApartment[apartmentId];
  const prevWaterM3 = Number(prevSensor?.waterM3 || 0);
  const nextWaterM3 = payload.waterM3 !== undefined ? Number(payload.waterM3) : prevWaterM3;

  const updated = {
    ...prevSensor,
    ...payload,
    apartmentId,
    lastUpdated: new Date().toISOString()
  };
  sensorsByApartment[apartmentId] = updated;

  const dev = devicesByApartment[apartmentId];

  // Đồng bộ logic tự động hiển thị trên App/BMS nếu đang bật auto
  if (dev.autoCorridor) {
    dev.corridorLight = Boolean(updated.isDark && updated.motionAlert);
  }
  if (dev.autoFan) {
    dev.fanOn = Boolean(updated.gasAlert || updated.tempAlert || updated.airAlert);
  }

  // Phát hiện & ghi nhận cảnh báo PCCC
  const isFire = Boolean(updated.gasAlert || updated.tempAlert);
  if (isFire) {
    addAlertIfReady(
      apartmentId,
      'PCCC',
      'CRITICAL',
      'CẢNH BÁO PCCC KHẨN CẤP',
      `Phát hiện Gas=${updated.gasPpm} ppm, Nhiệt=${updated.temperature}°C tại ${apartmentId}. Đã ngắt van/điện & mở cửa thoát hiểm!`
    );
  }

  // Phát hiện rò rỉ nước & tiêu thụ nước bất thường
  if (updated.waterAlert) {
    addAlertIfReady(
      apartmentId,
      'WATER_LEAK',
      'CRITICAL',
      'CẢNH BÁO RÒ RỈ NƯỚC SÀN',
      `Độ ẩm sàn đạt ${updated.waterLeakPercent}% (chỉ số ${nextWaterM3} m³). Đã tự động khóa van cấp nước!`
    );
  } else if (nextWaterM3 - prevWaterM3 >= 0.02) {
    addAlertIfReady(
      apartmentId,
      'WATER_ABNORMAL',
      'WARNING',
      'TIÊU THỤ NƯỚC BẤT THƯỜNG',
      `Lưu lượng nước tăng đột biến (${prevWaterM3.toFixed(2)} -> ${nextWaterM3.toFixed(2)} m³) tại ${apartmentId}.`
    );
  }

  // Phát hiện đột nhập
  if (updated.intruderAlert) {
    addAlertIfReady(
      apartmentId,
      'INTRUDER',
      'CRITICAL',
      'CẢNH BÁO ĐỘT NHẬP',
      `Chế độ Vắng nhà đang bật nhưng phát hiện ${updated.doorSensorOpen ? 'cửa bị mở' : 'chuyển động'} tại ${apartmentId}!`
    );
  }

  // Ô nhiễm không khí
  if (updated.airAlert) {
    addAlertIfReady(
      apartmentId,
      'AIR_QUALITY',
      'WARNING',
      'CẢNH BÁO Ô NHIỄM KHÔNG KHÍ',
      `CO=${updated.coPpm} ppm, PM2.5=${updated.pm25} µg/m³. Quạt lọc khí đã được kích hoạt.`,
      30000
    );
  }

  // Ghi nhật ký quẹt thẻ RFID (bắt cạnh lên để tránh ghi trùng trong 6s)
  const floorNum = parseFloorFromAptId(apartmentId);
  if (updated.rfidTapped && !lastRfidState) {
    addAccessLog(
      apartmentId,
      'Thẻ từ RFID cư dân',
      `Quẹt thẻ hợp lệ tại ${apartmentId} - Mở cửa/Barie & Phân tầng thang máy Tầng ${floorNum}`
    );
  }
  lastRfidState = Boolean(updated.rfidTapped);

  // Cập nhật bản đồ báo cháy của tầng tương ứng
  const floorObj = floorsMap.find((f) => f.floor === floorNum);
  if (floorObj) {
    floorObj.fireAlarm = isFire;
    floorObj.waterAlert = Boolean(updated.waterAlert);
    floorObj.intruderAlert = Boolean(updated.intruderAlert);
    floorObj.powerActive = updated.valveOpen !== false;
    floorObj.note = isFire
      ? `BÁO CHÁY ${apartmentId} - Đã ngắt điện/van & mở thoát hiểm`
      : updated.waterAlert
      ? `RÒ NƯỚC ${apartmentId} - Đã khóa van`
      : updated.intruderAlert
      ? `ĐỘT NHẬP ${apartmentId}`
      : `Node IoT ${apartmentId} hoạt động ổn định`;
  }

  // Cập nhật chỉ số hiển thị trên hóa đơn điện/nước chưa thanh toán
  const bills = billsByApartment[apartmentId] || [];
  const elecBill = bills.find((b) => b.category === 'ELECTRIC' && b.status === 'UNPAID');
  if (elecBill && updated.electricityKwh !== undefined) {
    elecBill.usageText = `${Number(updated.electricityKwh).toFixed(2)} kWh × 2.800đ`;
    elecBill.amount = Math.round(Number(updated.electricityKwh) * 2800);
  }
  const waterBill = bills.find((b) => b.category === 'WATER' && b.status === 'UNPAID');
  if (waterBill && updated.waterM3 !== undefined) {
    waterBill.usageText = `${Number(updated.waterM3).toFixed(2)} m³ × 12.000đ`;
    waterBill.amount = Math.round(Number(updated.waterM3) * 12000);
  }

  res.json({
    success: true,
    apartmentId,
    activeHardwareApartment,
    sensors: updated,
    devices: dev
  });
});

app.get('/api/sensors/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  res.json(sensorsByApartment[apartmentId]);
});

// ================= DEVICES & SCENES =================
app.get('/api/devices/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  res.json(devicesByApartment[apartmentId]);
});

app.put('/api/devices/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  const allowedKeys = [
    'livingRoomLight',
    'bedroomLight',
    'corridorLight',
    'fanOn',
    'manualAlarm',
    'acOn',
    'curtainOpen',
    'doorUnlocked',
    'barrierOpen',
    'awayMode',
    'autoCorridor',
    'autoFan'
  ];

  const current = devicesByApartment[apartmentId];
  const updates = req.body || {};
  for (const k of allowedKeys) {
    if (typeof updates[k] === 'boolean') {
      current[k] = updates[k];
    }
  }
  res.json({
    success: true,
    apartmentId,
    devices: current
  });
});

app.post('/api/scenes/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  const { scene } = req.body || {};
  ensureApartment(apartmentId);

  const dev = devicesByApartment[apartmentId];
  let sceneLabel = '';

  if (scene === 'HOME') {
    Object.assign(dev, {
      livingRoomLight: true,
      bedroomLight: true,
      acOn: true,
      curtainOpen: true,
      awayMode: false,
      autoCorridor: true,
      autoFan: true
    });
    sceneLabel = 'Về nhà (HOME)';
  } else if (scene === 'SLEEP') {
    Object.assign(dev, {
      livingRoomLight: false,
      bedroomLight: false,
      acOn: true,
      curtainOpen: false,
      doorUnlocked: false,
      awayMode: false
    });
    sceneLabel = 'Đi ngủ (SLEEP)';
  } else if (scene === 'AWAY') {
    Object.assign(dev, {
      livingRoomLight: false,
      bedroomLight: false,
      corridorLight: false,
      fanOn: false,
      acOn: false,
      curtainOpen: false,
      doorUnlocked: false,
      barrierOpen: false,
      awayMode: true,
      autoCorridor: true,
      autoFan: true
    });
    sceneLabel = 'Ra ngoài / Chống trộm (AWAY)';
  } else {
    return res.status(400).json({
      success: false,
      message: 'Ngữ cảnh không hợp lệ. Chỉ hỗ trợ HOME, SLEEP, AWAY.'
    });
  }

  res.json({
    success: true,
    scene,
    message: `Đã kích hoạt ngữ cảnh ${sceneLabel}`,
    devices: dev
  });
});

// ================= ACCESS CONTROL & TEMPORARY PIN =================
app.get('/api/access/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  const now = Date.now();
  const activePins = pinsByApartment[apartmentId].filter(
    (p) => !p.used && new Date(p.expiresAt).getTime() > now
  );
  res.json({
    apartmentId,
    doorUnlocked: devicesByApartment[apartmentId].doorUnlocked,
    doorSensorOpen: sensorsByApartment[apartmentId].doorSensorOpen,
    activePins,
    logs: accessLogsByApartment[apartmentId]
  });
});

app.post('/api/access/pin/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  const { guestName = 'Khách / Shipper', expiresMinutes = 60 } = req.body || {};
  ensureApartment(apartmentId);

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const pinItem = {
    code,
    apartmentId,
    guestName,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + Number(expiresMinutes) * 60000).toISOString(),
    used: false
  };
  pinsByApartment[apartmentId].unshift(pinItem);

  addAccessLog(
    apartmentId,
    'Cấp mã PIN tạm thời',
    `Tạo PIN ${code} cho "${guestName}" (hiệu lực ${expiresMinutes} phút)`
  );

  res.json({
    success: true,
    message: `Đã tạo mã PIN tạm thời ${code}`,
    pin: pinItem
  });
});

app.post('/api/access/verify-pin', (req, res) => {
  const { apartmentId = 'A-1204', pin } = req.body || {};
  ensureApartment(apartmentId);

  if (!pin) {
    return res.status(400).json({ success: false, message: 'Thiếu mã PIN.' });
  }

  const now = Date.now();
  const matched = pinsByApartment[apartmentId].find(
    (p) => p.code === String(pin).trim() && !p.used && new Date(p.expiresAt).getTime() > now
  );

  if (!matched) {
    addAccessLog(apartmentId, 'Nhập mã PIN', `Mã PIN ${pin} không hợp lệ hoặc đã hết hạn`, 'FAILED');
    return res.status(401).json({
      success: false,
      message: 'Mã PIN không đúng hoặc đã hết hạn!'
    });
  }

  matched.used = true;
  matched.usedAt = new Date().toISOString();
  devicesByApartment[apartmentId].doorUnlocked = true;

  const floorNum = parseFloorFromAptId(apartmentId);
  addAccessLog(
    apartmentId,
    'PIN Khách & Thang máy',
    `Xác thực PIN ${matched.code} (${matched.guestName}) - Mở khóa cửa & Phân tầng thang máy Tầng ${floorNum}`
  );

  res.json({
    success: true,
    apartmentId,
    floor: floorNum,
    guestName: matched.guestName,
    doorUnlocked: true,
    message: `Xác thực thành công cho ${matched.guestName}. Đã mở cửa & cấp quyền thang máy Tầng ${floorNum}!`
  });
});

// ================= PARKING & LPR =================
app.get('/api/parking', (req, res) => {
  const apartmentId = req.query.apartmentId || 'A-1204';
  ensureApartment(apartmentId);
  res.json(buildParkingSummary(apartmentId));
});

app.post('/api/parking/plate-checkin', (req, res) => {
  const { plate = '', apartmentId = 'A-1204' } = req.body || {};
  ensureApartment(apartmentId);

  const normalized = String(plate).trim().toUpperCase();
  if (!normalized) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập biển số xe.' });
  }

  let reg = parkingState.registeredPlates.find(
    (item) => item.plate.toUpperCase() === normalized
  );
  if (!reg) {
    for (let fl = 1; fl <= 15; fl++) {
      const apt = getDefaultApartmentForFloor(fl);
      const info = getParkingInfoForApartment(apt);
      if (info.plate.toUpperCase() === normalized) {
        reg = { plate: info.plate, apartmentId: apt, slot: info.slotCode };
        break;
      }
    }
  }
  const targetApt = reg ? reg.apartmentId : apartmentId;
  ensureApartment(targetApt);

  devicesByApartment[targetApt].barrierOpen = true;

  const eventItem = {
    id: `LPR-${Date.now()}`,
    plate: normalized,
    apartmentId: targetApt,
    recognized: Boolean(reg),
    action: reg
      ? `Biển số cư dân (${reg.slot}) - Mở Barie tự động`
      : 'Xe khách đăng ký qua BMS - Mở Barie tạm thời',
    timestamp: new Date().toISOString()
  };
  parkingState.recentPlateEvents.unshift(eventItem);
  if (parkingState.recentPlateEvents.length > 20) parkingState.recentPlateEvents.pop();

  addAccessLog(targetApt, 'LPR Camera Bãi xe', `${normalized}: ${eventItem.action}`);

  res.json({
    success: true,
    recognized: Boolean(reg),
    plate: normalized,
    apartmentId: targetApt,
    barrierOpen: true,
    message: reg
      ? `Nhận diện biển số cư dân ${normalized} (${reg.slot}). Đã mở Barie!`
      : `Đã mở Barie cho biển số khách ${normalized}.`,
    parking: buildParkingSummary(targetApt)
  });
});

// ================= ALERTS =================
app.get('/api/alerts/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  res.json({
    apartmentId,
    count: alertsByApartment[apartmentId].length,
    alerts: alertsByApartment[apartmentId]
  });
});

app.delete('/api/alerts/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  alertsByApartment[apartmentId] = [];
  const floorNum = parseFloorFromAptId(apartmentId);
  const floorObj = floorsMap.find((f) => f.floor === floorNum);
  if (floorObj) {
    floorObj.fireAlarm = false;
    floorObj.waterAlert = false;
    floorObj.intruderAlert = false;
    floorObj.powerActive = true;
    floorObj.note = 'Đã xác nhận & xóa nhật ký cảnh báo';
  }
  res.json({ success: true, message: 'Đã xóa toàn bộ nhật ký cảnh báo.' });
});

app.delete('/api/alerts/:apartmentId/:alertId', (req, res) => {
  const { apartmentId, alertId } = req.params;
  ensureApartment(apartmentId);
  alertsByApartment[apartmentId] = alertsByApartment[apartmentId].filter((a) => a.id !== alertId);
  res.json({ success: true, alerts: alertsByApartment[apartmentId] });
});

// ================= DANH SÁCH 15 TẦNG & CĂN HỘ TOÀN TÒA NHÀ =================
app.get('/api/apartments', (req, res) => {
  const list = floorsMap.map((f) => {
    const apartmentId = getDefaultApartmentForFloor(f.floor);
    ensureApartment(apartmentId);
    const s = sensorsByApartment[apartmentId];
    return {
      floor: f.floor,
      label: f.label,
      apartmentId,
      isHardwareLive: apartmentId === activeHardwareApartment,
      fireAlarm: f.fireAlarm,
      waterAlert: f.waterAlert,
      intruderAlert: f.intruderAlert,
      powerActive: f.powerActive,
      temperature: s.temperature,
      gasPpm: s.gasPpm
    };
  });
  res.json({
    buildingName: 'SmartSky Residence - Tòa A',
    activeHardwareApartment,
    floors: list
  });
});

app.get('/api/bms/active-apartment', (req, res) => {
  res.json({
    apartmentId: activeHardwareApartment,
    floor: parseFloorFromAptId(activeHardwareApartment)
  });
});

app.post('/api/bms/active-apartment', (req, res) => {
  const { apartmentId = 'A-1204' } = req.body || {};
  ensureApartment(apartmentId);
  activeHardwareApartment = apartmentId;
  res.json({
    success: true,
    apartmentId: activeHardwareApartment,
    floor: parseFloorFromAptId(activeHardwareApartment),
    message: `Đã chuyển mạch ESP32 sang ${activeHardwareApartment} (Tầng ${parseFloorFromAptId(activeHardwareApartment)})`
  });
});

// ================= BILLS & PAYMENTS =================
app.get('/api/bills/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  const bills = billsByApartment[apartmentId];
  const unpaidTotal = bills
    .filter((b) => b.status !== 'PAID')
    .reduce((sum, b) => sum + b.amount, 0);
  const paidTotal = bills
    .filter((b) => b.status === 'PAID')
    .reduce((sum, b) => sum + b.amount, 0);

  res.json({
    apartmentId,
    unpaidTotal,
    paidTotal,
    bills
  });
});

app.post('/api/bills/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  const { title, category = 'SERVICE', usageText = 'Phí phát sinh', amount = 0 } = req.body || {};
  ensureApartment(apartmentId);

  if (!title || Number(amount) <= 0) {
    return res.status(400).json({ success: false, message: 'Thiếu tiêu đề hoặc số tiền hợp lệ.' });
  }

  const newBill = {
    id: `BILL-${Date.now()}`,
    apartmentId,
    title,
    category,
    usageText,
    amount: Number(amount),
    status: 'UNPAID',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    paidAt: null
  };
  billsByApartment[apartmentId].unshift(newBill);
  res.json({ success: true, bill: newBill });
});

app.post('/api/bills/pay/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  const { billId } = req.body || {};
  ensureApartment(apartmentId);

  let paidCount = 0;
  let paidAmount = 0;
  const now = new Date().toISOString();

  billsByApartment[apartmentId].forEach((bill) => {
    if (bill.status !== 'PAID' && (!billId || bill.id === billId)) {
      bill.status = 'PAID';
      bill.paidAt = now;
      paidCount += 1;
      paidAmount += bill.amount;
    }
  });

  if (paidCount === 0) {
    return res.json({
      success: true,
      message: 'Không có hóa đơn chưa thanh toán.',
      paidAmount: 0,
      bills: billsByApartment[apartmentId]
    });
  }

  res.json({
    success: true,
    message: `Thanh toán thành công ${paidCount} hóa đơn (${paidAmount.toLocaleString('vi-VN')}đ)!`,
    paidAmount,
    bills: billsByApartment[apartmentId]
  });
});

// ================= MAINTENANCE REQUESTS & BMS =================
app.get('/api/requests/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  ensureApartment(apartmentId);
  res.json({
    apartmentId,
    requests: requestsByApartment[apartmentId]
  });
});

app.post('/api/requests/:apartmentId', (req, res) => {
  const { apartmentId } = req.params;
  const { title, category = 'Kỹ thuật', description = '' } = req.body || {};
  ensureApartment(apartmentId);

  if (!title) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề yêu cầu.' });
  }

  const item = {
    id: `REQ-${Date.now()}`,
    apartmentId,
    title,
    category,
    description,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    resolvedAt: null
  };
  requestsByApartment[apartmentId].unshift(item);
  res.json({
    success: true,
    message: 'Đã gửi yêu cầu bảo trì tới Ban Quản Lý!',
    request: item
  });
});

app.get('/api/bms/overview', (req, res) => {
  ensureApartment('A-1204');

  const allBills = Object.values(billsByApartment).flat();
  const collectedRevenue = allBills
    .filter((b) => b.status === 'PAID')
    .reduce((sum, b) => sum + b.amount, 0);
  const pendingRevenue = allBills
    .filter((b) => b.status !== 'PAID')
    .reduce((sum, b) => sum + b.amount, 0);

  const allRequests = Object.values(requestsByApartment)
    .flat()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const allAlerts = Object.values(alertsByApartment)
    .flat()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    buildingName: 'SmartSky Residence - Tòa A',
    updatedAt: new Date().toISOString(),
    floors: floorsMap,
    parking: buildParkingSummary('A-1204'),
    apartmentA1204: {
      sensors: sensorsByApartment['A-1204'],
      devices: devicesByApartment['A-1204']
    },
    revenue: {
      baseBuildingPaid: 48500000,
      apartmentCollected: collectedRevenue,
      totalCollected: 48500000 + collectedRevenue,
      pendingCollection: pendingRevenue
    },
    alerts: allAlerts.slice(0, 20),
    requests: allRequests
  });
});

app.post('/api/bms/requests/:id/resolve', (req, res) => {
  const { id } = req.params;
  let found = null;
  for (const list of Object.values(requestsByApartment)) {
    const reqItem = list.find((r) => r.id === id);
    if (reqItem) {
      reqItem.status = 'RESOLVED';
      reqItem.resolvedAt = new Date().toISOString();
      found = reqItem;
      break;
    }
  }
  if (!found) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy phiếu sửa chữa.' });
  }
  res.json({
    success: true,
    message: `Đã hoàn tất phiếu ${id}`,
    request: found
  });
});

// ================= WEB BMS DASHBOARD (GET /bms) =================
app.get('/bms', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BMS Dashboard - Chung cư Thông minh</title>
  <style>
    :root {
      --bg: #0b1120;
      --card: #111827;
      --border: #1f2937;
      --text: #f3f4f6;
      --muted: #9ca3af;
      --blue: #3b82f6;
      --green: #10b981;
      --red: #ef4444;
      --amber: #f59e0b;
      --cyan: #06b6d4;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: 20px;
      line-height: 1.5;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
      background: linear-gradient(135deg, #111827, #1e293b);
      border: 1px solid var(--border);
      border-radius: 14px;
      margin-bottom: 18px;
    }
    .header h1 { font-size: 20px; font-weight: 700; color: #fff; }
    .header p { font-size: 13px; color: var(--muted); }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.35);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 16px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
    }
    .col-6 { grid-column: span 6; }
    .col-4 { grid-column: span 4; }
    .col-8 { grid-column: span 8; }
    .col-12 { grid-column: span 12; }
    @media (max-width: 1024px) {
      .col-6, .col-4, .col-8 { grid-column: span 12; }
    }
    .card-title {
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #e5e7eb;
    }
    .floors-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
    }
    .floor-box {
      padding: 10px 8px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #0f172a;
      text-align: center;
      font-size: 12px;
    }
    .floor-box.ok { border-color: rgba(16, 185, 129, 0.35); }
    .floor-box.alarm {
      background: rgba(239, 68, 68, 0.2);
      border-color: var(--red);
      animation: pulse 1s infinite;
    }
    .floor-box.warn {
      background: rgba(245, 158, 11, 0.18);
      border-color: var(--amber);
    }
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
      50% { box-shadow: 0 0 12px 2px rgba(239, 68, 68, 0.7); }
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .metric {
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px;
    }
    .metric .label { font-size: 11px; color: var(--muted); }
    .metric .val { font-size: 18px; font-weight: 700; margin-top: 4px; }
    .parking-row { display: flex; gap: 10px; margin-bottom: 12px; }
    .parking-box {
      flex: 1;
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
    }
    .form-row { display: flex; gap: 8px; margin-top: 10px; }
    input {
      flex: 1;
      background: #0f172a;
      border: 1px solid #374151;
      border-radius: 8px;
      padding: 8px 12px;
      color: #fff;
      font-size: 13px;
    }
    button {
      background: var(--blue);
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
    button:hover { opacity: 0.9; }
    button.btn-green { background: var(--green); }
    .list { display: flex; flex-direction: column; gap: 8px; max-height: 260px; overflow-y: auto; }
    .list-item {
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 13px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }
    .tag {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
    }
    .tag-red { background: rgba(239,68,68,.2); color: #fca5a5; }
    .tag-amber { background: rgba(245,158,11,.2); color: #fcd34d; }
    .tag-green { background: rgba(16,185,129,.2); color: #6ee7b7; }
    .tag-blue { background: rgba(59,130,246,.2); color: #93c5fd; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>🏢 TRUNG TÂM ĐIỀU HÀNH CHUNG CƯ THÔNG MINH (BMS)</h1>
      <p id="subtitle">SmartSky Residence - Tự động cập nhật mỗi 3 giây</p>
    </div>
    <div class="badge" id="conn-badge">● ONLINE · API 3s</div>
  </div>

  <div class="grid">
    <div class="card col-6">
      <div class="card-title">
        <span>🔥 Bản đồ Báo cháy & Nguồn điện 15 Tầng</span>
        <span style="font-size:12px;color:var(--muted)">Tầng 12 gắn Node A-1204</span>
      </div>
      <div class="floors-grid" id="floors-grid"></div>
    </div>

    <div class="card col-6">
      <div class="card-title">
        <span>🌡️ Thông số Căn hộ A-1204 & Smart Metering</span>
        <span id="valve-status" class="tag tag-green">Van & Điện: ĐANG CẤP</span>
      </div>
      <div class="metrics-grid" id="metrics-grid"></div>
    </div>

    <div class="card col-6">
      <div class="card-title">
        <span>🚗 Bãi đỗ xe Tầng hầm B1 / B2 & Barie LPR</span>
        <span id="barrier-status" class="tag tag-blue">Barie: ĐÓNG</span>
      </div>
      <div class="parking-row" id="parking-row"></div>
      <div class="form-row">
        <input id="plate-input" type="text" value="43A-567.89" placeholder="Nhập biển số xe (VD: 43A-567.89)" />
        <button onclick="openBarrierByPlate()">Nhận diện & Mở Barie</button>
      </div>
      <div id="plate-msg" style="font-size:12px;color:#6ee7b7;margin-top:6px;"></div>
    </div>

    <div class="card col-6">
      <div class="card-title">
        <span>💰 Doanh thu Phí dịch vụ & Hóa đơn</span>
      </div>
      <div class="metrics-grid" id="revenue-grid"></div>
    </div>

    <div class="card col-6">
      <div class="card-title">
        <span>🚨 Nhật ký Sự cố & Cảnh báo An toàn</span>
      </div>
      <div class="list" id="alerts-list"></div>
    </div>

    <div class="card col-6">
      <div class="card-title">
        <span>🛠️ Danh sách Phiếu sửa chữa Cư dân</span>
      </div>
      <div class="list" id="requests-list"></div>
    </div>
  </div>

  <script>
    const fmtMoney = (n) => Number(n || 0).toLocaleString('vi-VN') + ' đ';

    async function loadOverview() {
      try {
        const res = await fetch('/api/bms/overview');
        const data = await res.json();

        document.getElementById('subtitle').innerText =
          data.buildingName + ' · Cập nhật lúc ' + new Date(data.updatedAt).toLocaleTimeString('vi-VN');

        const floorsEl = document.getElementById('floors-grid');
        floorsEl.innerHTML = data.floors.slice().reverse().map(f => {
          const cls = f.fireAlarm ? 'alarm' : (f.waterAlert || f.intruderAlert ? 'warn' : 'ok');
          const status = f.fireAlarm ? '🔥 BÁO CHÁY' : f.waterAlert ? '💧 RÒ NƯỚC' : f.intruderAlert ? '🚨 TRỘM' : '✅ An toàn';
          const pwr = f.powerActive ? '⚡ Điện ON' : '⛔ Ngắt điện';
          return '<div class="floor-box ' + cls + '">' +
            '<strong>' + f.label + '</strong><br/>' +
            '<span>' + status + '</span><br/>' +
            '<span style="color:#9ca3af">' + pwr + '</span>' +
          '</div>';
        }).join('');

        const s = data.apartmentA1204.sensors;
        const valveEl = document.getElementById('valve-status');
        valveEl.className = 'tag ' + (s.valveOpen ? 'tag-green' : 'tag-red');
        valveEl.innerText = s.valveOpen ? 'Van & Điện: ĐANG CẤP' : 'Van & Điện: ĐÃ NGẮT';

        document.getElementById('metrics-grid').innerHTML = [
          { label: 'Nhiệt / Độ ẩm', val: s.temperature + '°C / ' + s.humidity + '%' },
          { label: 'Khói / Gas', val: s.gasPpm + ' ppm' },
          { label: 'CO / PM2.5', val: s.coPpm + ' ppm / ' + s.pm25 },
          { label: 'Rò rỉ nước sàn', val: s.waterLeakPercent + '%' },
          { label: 'Ánh sáng LDR', val: s.lightPercent + '%' },
          { label: 'Điện / Nước', val: Number(s.electricityKwh).toFixed(1) + ' kWh · ' + Number(s.waterM3).toFixed(2) + ' m³' }
        ].map(m => '<div class="metric"><div class="label">' + m.label + '</div><div class="val">' + m.val + '</div></div>').join('');

        const p = data.parking;
        const barEl = document.getElementById('barrier-status');
        barEl.className = 'tag ' + (p.residentSlot.barrierOpen ? 'tag-green' : 'tag-blue');
        barEl.innerText = p.residentSlot.barrierOpen ? 'Barie: ĐANG MỞ' : 'Barie: ĐÓNG';

        document.getElementById('parking-row').innerHTML =
          '<div class="parking-box"><strong>' + p.b1.name + '</strong><div>Còn trống: <b>' + p.b1.available + '/' + p.b1.total + '</b></div><div style="font-size:12px;color:#9ca3af">Ô P1204: ' + (p.residentSlot.occupied ? '🚗 Có xe (' + p.residentSlot.distanceCm + 'cm)' : '🟢 Trống (' + p.residentSlot.distanceCm + 'cm)') + '</div></div>' +
          '<div class="parking-box"><strong>' + p.b2.name + '</strong><div>Còn trống: <b>' + p.b2.available + '/' + p.b2.total + '</b></div><div style="font-size:12px;color:#9ca3af">Biển số ĐK: ' + p.residentSlot.plate + '</div></div>';

        document.getElementById('revenue-grid').innerHTML = [
          { label: 'Tổng đã thu toàn tòa', val: fmtMoney(data.revenue.totalCollected) },
          { label: 'Đã thu A-1204', val: fmtMoney(data.revenue.apartmentCollected) },
          { label: 'Chờ thanh toán A-1204', val: fmtMoney(data.revenue.pendingCollection) }
        ].map(r => '<div class="metric"><div class="label">' + r.label + '</div><div class="val" style="font-size:15px">' + r.val + '</div></div>').join('');

        document.getElementById('alerts-list').innerHTML = data.alerts.length
          ? data.alerts.map(a => {
              const tCls = a.severity === 'CRITICAL' ? 'tag-red' : a.severity === 'WARNING' ? 'tag-amber' : 'tag-blue';
              return '<div class="list-item"><div><b>' + a.title + '</b><div style="font-size:12px;color:#9ca3af">' + a.message + '</div></div><span class="tag ' + tCls + '">' + new Date(a.timestamp).toLocaleTimeString('vi-VN') + '</span></div>';
            }).join('')
          : '<div style="color:#9ca3af;font-size:13px">Chưa có sự cố nào được ghi nhận.</div>';

        document.getElementById('requests-list').innerHTML = data.requests.length
          ? data.requests.map(r => {
              const done = r.status === 'RESOLVED';
              const tag = done ? '<span class="tag tag-green">Hoàn tất</span>' : '<button class="btn-green" onclick="resolveRequest(\\'' + r.id + '\\')">Hoàn tất</button>';
              return '<div class="list-item"><div><b>[' + r.apartmentId + '] ' + r.title + '</b><div style="font-size:12px;color:#9ca3af">' + (r.description || r.category) + ' · ' + r.status + '</div></div>' + tag + '</div>';
            }).join('')
          : '<div style="color:#9ca3af;font-size:13px">Không có phiếu sửa chữa.</div>';
      } catch (e) {
        document.getElementById('conn-badge').innerText = '● MẤT KẾT NỐI';
      }
    }

    async function openBarrierByPlate() {
      const plate = document.getElementById('plate-input').value;
      const res = await fetch('/api/parking/plate-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate, apartmentId: 'A-1204' })
      });
      const data = await res.json();
      document.getElementById('plate-msg').innerText = data.message || '';
      loadOverview();
    }

    async function resolveRequest(id) {
      await fetch('/api/bms/requests/' + id + '/resolve', { method: 'POST' });
      loadOverview();
    }

    loadOverview();
    setInterval(loadOverview, 3000);
  </script>
</body>
</html>`);
});

async function startServer() {
  await initializeFirebase();
  app.listen(PORT, () => {
    console.log(`Smart Apartment BMS Backend running on http://localhost:${PORT}`);
    console.log(`BMS Web Dashboard: http://localhost:${PORT}/bms`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});