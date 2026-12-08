import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

export default function ApartmentTab({ apartmentId = 'A-1204', sensors, devices, onToggleDevice, onScene }) {
  const s = sensors || {};
  const d = devices || {};

  const metrics = [
    {
      title: 'Nhiệt độ & Độ ẩm',
      value: `${s.temperature ?? '--'}°C / ${s.humidity ?? '--'}%`,
      sub: s.tempAlert ? 'Quá nhiệt (>=40°C)' : 'Môi trường ổn định',
      alert: Boolean(s.tempAlert),
    },
    {
      title: 'Khói & Gas (MQ-2)',
      value: `${s.gasPpm ?? '--'} ppm`,
      sub: s.gasAlert ? 'CẢNH BÁO RÒ GAS!' : 'An toàn PCCC',
      alert: Boolean(s.gasAlert),
    },
    {
      title: 'CO & Bụi mịn PM2.5',
      value: `${s.coPpm ?? '--'} / ${s.pm25 ?? '--'}`,
      sub: s.airAlert ? 'Ô nhiễm - Đang lọc khí' : 'Không khí trong lành',
      alert: Boolean(s.airAlert),
    },
    {
      title: 'Rò nước & Van cấp',
      value: `${s.waterLeakPercent ?? 0}%`,
      sub: s.valveOpen === false ? 'Đã khóa van & ngắt điện' : 'Van điện/nước đang mở',
      alert: Boolean(s.waterAlert) || s.valveOpen === false,
    },
    {
      title: 'Ánh sáng LDR & PIR',
      value: `${s.lightPercent ?? '--'}%`,
      sub: `${s.isDark ? 'Trời tối' : 'Đủ sáng'} · PIR: ${s.motionAlert ? '🏃 Có người' : 'Yên tĩnh'}`,
      alert: Boolean(s.intruderAlert),
    },
    {
      title: 'Điện & Nước (Meter)',
      value: `${Number(s.electricityKwh || 0).toFixed(1)} kWh`,
      sub: `Nước: ${Number(s.waterM3 || 0).toFixed(2)} m³`,
      alert: false,
    },
  ];

  const alarmAutoActive = Boolean(
    s.gasAlert || s.tempAlert || s.waterAlert || s.intruderAlert
  );

  const deviceControls = [
    { key: 'livingRoomLight', label: '💡 Đèn phòng khách (LED Vàng)' },
    { key: 'bedroomLight', label: '🛏️ Đèn phòng ngủ (LED Trắng)' },
    { key: 'corridorLight', label: '🚶 Đèn hành lang (LED Xanh dương)', disabled: d.autoCorridor },
    { key: 'fanOn', label: '🌀 Quạt hút khói & lọc khí (LED Xanh lá)', disabled: d.autoFan },
    {
      key: 'manualAlarm',
      label: alarmAutoActive
        ? '🚨 Đèn & Còi báo động (LED Đỏ - ĐANG BÁO ĐỘNG)'
        : '🚨 Đèn & Còi báo động (LED Đỏ)',
      forcedOn: alarmAutoActive,
    },
    { key: 'acOn', label: '❄️ Điều hòa không khí (LED Xanh ngọc)' },
    { key: 'curtainOpen', label: '🪟 Rèm cửa thông minh (Servo)' },
  ];

  const autoModes = [
    { key: 'awayMode', label: '🛡️ Chế độ Vắng nhà (Chống trộm PIR & Cửa)' },
    { key: 'autoCorridor', label: '🌙 Tự động đèn hành lang (Trời tối + PIR)' },
    { key: 'autoFan', label: '💨 Tự động quạt hút khi có Gas / CO / PM2.5' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Ngữ cảnh 1 chạm</Text>
      <View style={styles.sceneRow}>
        <TouchableOpacity style={[styles.sceneBtn, styles.sceneHome]} onPress={() => onScene('HOME')}>
          <Text style={styles.sceneText}>🏡 Về nhà</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.sceneBtn, styles.sceneSleep]} onPress={() => onScene('SLEEP')}>
          <Text style={styles.sceneText}>🌙 Đi ngủ</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.sceneBtn, styles.sceneAway]} onPress={() => onScene('AWAY')}>
          <Text style={styles.sceneText}>🔒 Ra ngoài</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Giám sát 6 thông số căn hộ {apartmentId}</Text>
      <View style={styles.grid}>
        {metrics.map((m) => (
          <View key={m.title} style={[styles.metricCard, m.alert && styles.metricAlert]}>
            <Text style={styles.metricTitle}>{m.title}</Text>
            <Text style={[styles.metricVal, m.alert && styles.textRed]}>{m.value}</Text>
            <Text style={styles.metricSub}>{m.sub}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Điều khiển thiết bị</Text>
      <View style={styles.card}>
        {deviceControls.map((item) => (
          <View key={item.key} style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.switchLabel}>{item.label}</Text>
              {item.disabled ? (
                <Text style={styles.autoNote}>Đang điều khiển bởi chế độ Tự động</Text>
              ) : null}
            </View>
            <Switch
              value={Boolean(item.forcedOn || d[item.key])}
              disabled={Boolean(item.disabled)}
              onValueChange={(val) => onToggleDevice(item.key, val)}
            />
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Chế độ Tự động / Thủ công</Text>
      <View style={styles.card}>
        {autoModes.map((item) => (
          <View key={item.key} style={styles.switchRow}>
            <Text style={[styles.switchLabel, { flex: 1, paddingRight: 8 }]}>{item.label}</Text>
            <Switch
              value={Boolean(d[item.key])}
              onValueChange={(val) => onToggleDevice(item.key, val)}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 28 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 8,
    marginBottom: 8,
  },
  sceneRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  sceneBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  sceneHome: { backgroundColor: '#16a34a' },
  sceneSleep: { backgroundColor: '#4f46e5' },
  sceneAway: { backgroundColor: '#ea580c' },
  sceneText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metricAlert: {
    backgroundColor: '#fef2f2',
    borderColor: '#ef4444',
  },
  metricTitle: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  metricVal: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginVertical: 4 },
  metricSub: { fontSize: 11, color: '#475569' },
  textRed: { color: '#dc2626' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: '#1e293b' },
  autoNote: { fontSize: 11, color: '#2563eb', marginTop: 2 },
});

