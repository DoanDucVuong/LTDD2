import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { apiClient } from './src/api/client';
import LoginScreen from './src/components/LoginScreen';
import ApartmentTab from './src/components/ApartmentTab';
import AccessTab from './src/components/AccessTab';
import AlertsTab from './src/components/AlertsTab';
import UtilitiesTab from './src/components/UtilitiesTab';

const TABS = [
  { key: 'apartment', label: '🏠 Căn hộ' },
  { key: 'access', label: '🔑 Ra vào' },
  { key: 'alerts', label: '🚨 Cảnh báo' },
  { key: 'utilities', label: '🏢 Tiện ích' },
];

export default function App() {
  const [apiUrl, setApiUrl] = useState('http://localhost:3000/api');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('apartment');

  const [sensors, setSensors] = useState(null);
  const [devices, setDevices] = useState(null);
  const [access, setAccess] = useState(null);
  const [parking, setParking] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [billsData, setBillsData] = useState(null);
  const [requests, setRequests] = useState([]);
  const [syncOk, setSyncOk] = useState(true);

  const lastPopupKeyRef = useRef('');

  const apartmentId = user?.apartmentId || 'A-1204';

  const syncAll = useCallback(async () => {
    if (!user) return;
    try {
      const [sRes, dRes, aRes, pRes, alRes, bRes, rRes] = await Promise.all([
        apiClient.getSensors(apiUrl, apartmentId),
        apiClient.getDevices(apiUrl, apartmentId),
        apiClient.getAccess(apiUrl, apartmentId),
        apiClient.getParking(apiUrl, apartmentId),
        apiClient.getAlerts(apiUrl, apartmentId),
        apiClient.getBills(apiUrl, apartmentId),
        apiClient.getRequests(apiUrl, apartmentId),
      ]);
      setSensors(sRes);
      setDevices(dRes);
      setAccess(aRes);
      setParking(pRes);
      setAlerts(alRes.alerts || []);
      setBillsData(bRes);
      setRequests(rRes.requests || []);
      setSyncOk(true);

      const activeEmergencies = [];
      if (sRes.gasAlert || sRes.tempAlert) activeEmergencies.push('PCCC (Cháy/Gas)');
      if (sRes.waterAlert) activeEmergencies.push('Rò rỉ nước sàn');
      if (sRes.intruderAlert) activeEmergencies.push('Đột nhập trái phép');

      const emergencyKey = activeEmergencies.join('|');
      if (emergencyKey && emergencyKey !== lastPopupKeyRef.current) {
        lastPopupKeyRef.current = emergencyKey;
        Alert.alert(
          '🚨 CẢNH BÁO KHẨN CẤP',
          `Phát hiện sự cố tại ${apartmentId}: ${activeEmergencies.join(', ')}. Vui lòng kiểm tra ngay!`,
          [{ text: 'Đã hiểu' }]
        );
      } else if (!emergencyKey) {
        lastPopupKeyRef.current = '';
      }
    } catch {
      setSyncOk(false);
    }
  }, [apiUrl, apartmentId, user]);

  useEffect(() => {
    if (!user) return;
    syncAll();
    const timer = setInterval(syncAll, 3000);
    return () => clearInterval(timer);
  }, [user, syncAll]);

  const handleLogin = async (username, password) => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await apiClient.login(apiUrl, username, password);
      setUser(res.user);
    } catch (err) {
      setAuthError(err.message || 'Không kết nối được tới máy chủ.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleToggleDevice = async (key, value) => {
    setDevices((prev) => ({ ...(prev || {}), [key]: value }));
    try {
      const res = await apiClient.updateDevices(apiUrl, apartmentId, { [key]: value });
      setDevices(res.devices);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const handleScene = async (scene) => {
    try {
      const res = await apiClient.triggerScene(apiUrl, apartmentId, scene);
      setDevices(res.devices);
      Alert.alert('Ngữ cảnh', res.message);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const handleCreatePin = async (guestName) => {
    try {
      const res = await apiClient.createPin(apiUrl, apartmentId, guestName);
      await syncAll();
      Alert.alert('Tạo PIN thành công', `Mã PIN: ${res.pin.code}`);
      return res.pin;
    } catch (err) {
      Alert.alert('Lỗi', err.message);
      return null;
    }
  };

  const handleVerifyPin = async (pin) => {
    try {
      const res = await apiClient.verifyPin(apiUrl, apartmentId, pin);
      await syncAll();
      Alert.alert('Xác thực thành công', res.message);
    } catch (err) {
      Alert.alert('PIN không hợp lệ', err.message);
    }
  };

  const handlePlateCheckin = async (plate) => {
    try {
      const res = await apiClient.plateCheckin(apiUrl, apartmentId, plate);
      await syncAll();
      Alert.alert('LPR Bãi xe', res.message);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const handleClearAlerts = async () => {
    try {
      await apiClient.clearAlerts(apiUrl, apartmentId);
      await syncAll();
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const handlePayBill = async (billId) => {
    try {
      const res = await apiClient.payBills(apiUrl, apartmentId, billId);
      await syncAll();
      Alert.alert('Thanh toán', res.message);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  const handleCreateRequest = async (payload) => {
    try {
      const res = await apiClient.createRequest(apiUrl, apartmentId, payload);
      await syncAll();
      Alert.alert('Bảo trì BMS', res.message);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  if (!user) {
    return (
      <>
        <ExpoStatusBar style="light" />
        <LoginScreen
          apiUrl={apiUrl}
          setApiUrl={setApiUrl}
          onLogin={handleLogin}
          loading={authLoading}
          error={authError}
        />
      </>
    );
  }

  const emergencyMessages = [];
  if (sensors?.gasAlert || sensors?.tempAlert) emergencyMessages.push('CHÁY / RÒ GAS');
  if (sensors?.waterAlert) emergencyMessages.push('RÒ RỈ NƯỚC');
  if (sensors?.intruderAlert) emergencyMessages.push('ĐỘT NHẬP');

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🏢 Căn hộ {apartmentId}</Text>
          <Text style={styles.headerSub}>
            {syncOk ? '● Trực tuyến · Đồng bộ 3s' : '○ Mất kết nối API'}
          </Text>
        </View>
        <Text style={styles.floorBadge}>Tầng {user.floor || 12}</Text>
      </View>

      {emergencyMessages.length > 0 ? (
        <View style={styles.emergencyBanner}>
          <Text style={styles.emergencyText}>
            🚨 KHẨN CẤP: {emergencyMessages.join(' · ')}
          </Text>
        </View>
      ) : null}

      <View style={styles.content}>
        {activeTab === 'apartment' && (
          <ApartmentTab
            sensors={sensors}
            devices={devices}
            onToggleDevice={handleToggleDevice}
            onScene={handleScene}
          />
        )}
        {activeTab === 'access' && (
          <AccessTab
            sensors={sensors}
            devices={devices}
            access={access}
            parking={parking}
            onToggleDevice={handleToggleDevice}
            onCreatePin={handleCreatePin}
            onVerifyPin={handleVerifyPin}
            onPlateCheckin={handlePlateCheckin}
          />
        )}
        {activeTab === 'alerts' && (
          <AlertsTab alerts={alerts} onClearAlerts={handleClearAlerts} />
        )}
        {activeTab === 'utilities' && (
          <UtilitiesTab
            user={user}
            billsData={billsData}
            requests={requests}
            onPayBill={handlePayBill}
            onCreateRequest={handleCreateRequest}
            onLogout={() => setUser(null)}
          />
        )}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, active && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  header: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  headerSub: { color: '#34d399', fontSize: 11, marginTop: 2 },
  floorBadge: {
    backgroundColor: '#1e293b',
    color: '#93c5fd',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '700',
  },
  emergencyBanner: {
    backgroundColor: '#dc2626',
    paddingVertical: 9,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  emergencyText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabItemActive: { borderTopWidth: 2, borderTopColor: '#2563eb' },
  tabLabel: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  tabLabelActive: { color: '#2563eb', fontWeight: '800' },
});
