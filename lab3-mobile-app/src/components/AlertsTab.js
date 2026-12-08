import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AlertsTab({ alerts, onClearAlerts }) {
  const list = alerts || [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Lịch sử Cảnh báo ({list.length})</Text>
        <TouchableOpacity style={styles.clearBtn} onPress={onClearAlerts}>
          <Text style={styles.clearText}>Xóa tất cả</Text>
        </TouchableOpacity>
      </View>

      {list.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>✅ Hệ thống an toàn, chưa có cảnh báo mới.</Text>
        </View>
      ) : (
        list.map((item) => {
          const isCritical = item.severity === 'CRITICAL';
          const isWarn = item.severity === 'WARNING';
          return (
            <View
              key={item.id}
              style={[
                styles.alertCard,
                isCritical ? styles.cardRed : isWarn ? styles.cardAmber : styles.cardBlue,
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.alertTitle}>{item.title}</Text>
                <Text style={styles.badge}>{item.severity}</Text>
              </View>
              <Text style={styles.alertMsg}>{item.message}</Text>
              <Text style={styles.time}>{new Date(item.timestamp).toLocaleString('vi-VN')}</Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 28 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  clearBtn: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  clearText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  emptyBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { color: '#475569', fontSize: 14, fontWeight: '600' },
  alertCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  cardRed: { backgroundColor: '#fef2f2', borderColor: '#fca5a5' },
  cardAmber: { backgroundColor: '#fffbeb', borderColor: '#fcd34d' },
  cardBlue: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', flex: 1 },
  badge: { fontSize: 11, fontWeight: '700', color: '#334155' },
  alertMsg: { fontSize: 13, color: '#334155', marginTop: 4 },
  time: { fontSize: 11, color: '#64748b', marginTop: 6 },
});

