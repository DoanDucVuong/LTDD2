import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function AccessTab({
  apartmentId = 'A-1204',
  floor = 12,
  sensors,
  devices,
  access,
  parking,
  onToggleDevice,
  onCreatePin,
  onVerifyPin,
  onPlateCheckin,
}) {
  const [guestName, setGuestName] = useState('Khách / Shipper');
  const [pinInput, setPinInput] = useState('');
  const [latestPin, setLatestPin] = useState('');

  const doorUnlocked = Boolean(devices?.doorUnlocked);
  const doorSensorOpen = Boolean(sensors?.doorSensorOpen);
  const motionAlert = Boolean(sensors?.motionAlert);
  const barrierOpen = Boolean(devices?.barrierOpen);
  const b1 = parking?.b1 || { total: 40, available: 13 };
  const b2 = parking?.b2 || { total: 80, available: 28 };
  const slot = parking?.residentSlot || {};
  const logs = access?.logs || [];
  const activePins = access?.activePins || [];

  const handleGenerate = async () => {
    const pin = await onCreatePin(guestName || 'Khách / Shipper');
    if (pin?.code) {
      setLatestPin(pin.code);
      setPinInput(pin.code);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Kiểm soát cửa căn hộ {apartmentId}</Text>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.bold}>Trạng thái khóa Servo: {doorUnlocked ? 'ĐANG MỞ' : 'ĐANG KHÓA'}</Text>
            <Text style={[styles.sub, doorSensorOpen && styles.redText]}>
              Cảm biến từ cửa: {doorSensorOpen ? '⚠️ Cửa đang mở / cạy' : '✅ Cửa đang đóng kín'}
            </Text>
            <Text style={[styles.sub, motionAlert && styles.redText]}>
              Cảm biến PIR: {motionAlert ? '🏃 Có chuyển động' : '✅ Không có người'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.btn, doorUnlocked ? styles.btnOrange : styles.btnBlue]}
            onPress={() => onToggleDevice('doorUnlocked', !doorUnlocked)}
          >
            <Text style={styles.btnText}>{doorUnlocked ? 'Khóa cửa' : 'Mở khóa'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Bãi đỗ xe Hầm B1 / B2 & Barie</Text>
      <View style={styles.card}>
        <View style={styles.parkingRow}>
          <View style={styles.parkingBox}>
            <Text style={styles.bold}>Hầm B1 (Ô tô)</Text>
            <Text style={styles.sub}>Trống: {b1.available}/{b1.total} chỗ</Text>
          </View>
          <View style={styles.parkingBox}>
            <Text style={styles.bold}>Hầm B2 (Xe máy)</Text>
            <Text style={styles.sub}>Trống: {b2.available}/{b2.total} chỗ</Text>
          </View>
        </View>
        <Text style={styles.sub}>
          {slot.slotCode || 'B1 - Ô P1204'} ({slot.plate || '43A-567.89'}): {slot.occupied ? `🚗 Có xe (${slot.distanceCm} cm)` : `🟢 Trống (${slot.distanceCm ?? '--'} cm)`}
        </Text>
        <View style={[styles.rowBetween, { marginTop: 10 }]}>
          <TouchableOpacity
            style={[styles.btn, { flex: 1 }, barrierOpen ? styles.btnOrange : styles.btnGreen]}
            onPress={() => onToggleDevice('barrierOpen', !barrierOpen)}
          >
            <Text style={styles.btnText}>{barrierOpen ? 'Đóng Barie' : 'Mở Barie'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnBlue, { flex: 1 }]}
            onPress={() => onPlateCheckin(slot.plate || '43A-567.89')}
          >
            <Text style={styles.btnText}>LPR Check-in {slot.plate || '43A-567.89'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Mã PIN tạm thời cho Khách / Shipper</Text>
      <View style={styles.card}>
        <TextInput
          style={styles.input}
          value={guestName}
          onChangeText={setGuestName}
          placeholder="Tên khách / Shipper"
        />
        <TouchableOpacity style={[styles.btn, styles.btnBlue]} onPress={handleGenerate}>
          <Text style={styles.btnText}>Tạo mã PIN 6 số (60 phút)</Text>
        </TouchableOpacity>

        {latestPin ? (
          <View style={styles.pinBanner}>
            <Text style={styles.pinBannerText}>Mã PIN mới cấp: {latestPin}</Text>
          </View>
        ) : null}

        {activePins.length > 0 ? (
          <Text style={[styles.sub, { marginTop: 8 }]}>
            PIN đang hiệu lực: {activePins.map((p) => `${p.code} (${p.guestName})`).join(', ')}
          </Text>
        ) : null}

        <View style={[styles.rowBetween, { marginTop: 10 }]}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            value={pinInput}
            onChangeText={setPinInput}
            keyboardType="numeric"
            placeholder="Nhập PIN 6 số để test mở khóa"
          />
          <TouchableOpacity
            style={[styles.btn, styles.btnGreen]}
            onPress={() => onVerifyPin(pinInput)}
          >
            <Text style={styles.btnText}>Test PIN</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Nhật ký RFID / FaceID / Thang máy Tầng {floor}</Text>
      <View style={styles.card}>
        {logs.length === 0 ? (
          <Text style={styles.sub}>Chưa có lịch sử ra vào.</Text>
        ) : (
          logs.slice(0, 15).map((log) => (
            <View key={log.id} style={styles.logItem}>
              <Text style={styles.bold}>{log.method}</Text>
              <Text style={styles.sub}>{log.detail}</Text>
              <Text style={styles.time}>{new Date(log.timestamp).toLocaleString('vi-VN')}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 28 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginTop: 8, marginBottom: 8 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  parkingRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  parkingBox: { flex: 1, backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  bold: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  sub: { fontSize: 12, color: '#475569', marginTop: 2 },
  redText: { color: '#dc2626', fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
    backgroundColor: '#f8fafc',
    fontSize: 13,
  },
  btn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center' },
  btnBlue: { backgroundColor: '#2563eb' },
  btnGreen: { backgroundColor: '#16a34a' },
  btnOrange: { backgroundColor: '#ea580c' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  pinBanner: {
    marginTop: 10,
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
    borderWidth: 1,
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  pinBannerText: { color: '#047857', fontWeight: '800', fontSize: 15 },
  logItem: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  time: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
});

