import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function UtilitiesTab({
  user,
  apartmentId,
  floor,
  billsData,
  requests,
  onPayBill,
  onCreateRequest,
  onLogout,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Điện / Nước');
  const [description, setDescription] = useState('');

  const bills = billsData?.bills || [];
  const unpaidTotal = billsData?.unpaidTotal || 0;
  const reqList = requests || [];

  const handleSubmit = async () => {
    if (!title.trim()) return;
    await onCreateRequest({ title: title.trim(), category, description: description.trim() });
    setTitle('');
    setDescription('');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.profileCard}>
        <Text style={styles.profileName}>{user?.fullName || `Cư dân ${apartmentId}`}</Text>
        <Text style={styles.profileSub}>
          Đang xem: Căn hộ {apartmentId || user?.apartmentId} · Tầng {floor || user?.floor} · {user?.parkingSlot} ({user?.licensePlate})
        </Text>
      </View>

      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Hóa đơn Điện / Nước / Quản lý</Text>
        {unpaidTotal > 0 ? (
          <TouchableOpacity style={styles.payAllBtn} onPress={() => onPayBill(null)}>
            <Text style={styles.payText}>Thanh toán tất cả</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.card}>
        {bills.map((bill) => {
          const isPaid = bill.status === 'PAID';
          return (
            <View key={bill.id} style={styles.billRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.bold}>{bill.title}</Text>
                <Text style={styles.sub}>{bill.usageText}</Text>
                <Text style={styles.amount}>{Number(bill.amount || 0).toLocaleString('vi-VN')} đ</Text>
              </View>
              {isPaid ? (
                <Text style={styles.paidBadge}>Đã thanh toán</Text>
              ) : (
                <TouchableOpacity style={styles.payBtn} onPress={() => onPayBill(bill.id)}>
                  <Text style={styles.payText}>Thanh toán ngay</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Gửi yêu cầu bảo trì tới BMS</Text>
      <View style={styles.card}>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Tiêu đề sự cố (VD: Sửa vòi nước bếp)"
        />
        <TextInput
          style={styles.input}
          value={category}
          onChangeText={setCategory}
          placeholder="Hạng mục (Điện / Nước / HVAC)"
        />
        <TextInput
          style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Mô tả chi tiết..."
        />
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.payText}>Gửi phiếu bảo trì</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Theo dõi trạng thái phiếu sửa chữa</Text>
      <View style={styles.card}>
        {reqList.length === 0 ? (
          <Text style={styles.sub}>Chưa có yêu cầu bảo trì nào.</Text>
        ) : (
          reqList.map((r) => (
            <View key={r.id} style={styles.reqRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bold}>{r.title}</Text>
                <Text style={styles.sub}>{r.description || r.category}</Text>
              </View>
              <Text
                style={[
                  styles.statusBadge,
                  r.status === 'RESOLVED' ? styles.statusDone : styles.statusWait,
                ]}
              >
                {r.status === 'RESOLVED' ? 'Hoàn tất' : r.status}
              </Text>
            </View>
          ))
        )}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 32 },
  profileCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  profileName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  profileSub: { color: '#cbd5e1', fontSize: 12, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginTop: 10, marginBottom: 8 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  bold: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  amount: { fontSize: 14, fontWeight: '800', color: '#2563eb', marginTop: 2 },
  payBtn: { backgroundColor: '#16a34a', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  payAllBtn: { backgroundColor: '#2563eb', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  payText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  paidBadge: { color: '#059669', fontWeight: '700', fontSize: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
    backgroundColor: '#f8fafc',
    fontSize: 13,
  },
  submitBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
  },
  reqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 8,
  },
  statusBadge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  statusDone: { backgroundColor: '#dcfce7', color: '#15803d' },
  statusWait: { backgroundColor: '#fef3c7', color: '#b45309' },
  logoutBtn: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 14,
  },
  logoutText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});

