import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LoginScreen({ apiUrl, setApiUrl, defaultLanUrl, onLogin, loading, error }) {
  const [username, setUsername] = useState('cudan1204');
  const [password, setPassword] = useState('123456');

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.badge}>SMART APARTMENT IoT & BMS</Text>
        <Text style={styles.title}>Chung cư Thông minh</Text>
        <Text style={styles.subtitle}>Đăng nhập cổng cư dân căn hộ A-1204</Text>

        <Text style={styles.label}>API URL Backend (Local hoặc Render)</Text>
        <TextInput
          style={styles.input}
          value={apiUrl}
          onChangeText={setApiUrl}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="http://localhost:3000/api"
        />

        <View style={styles.presetRow}>
          {defaultLanUrl && !defaultLanUrl.includes('localhost') ? (
            <TouchableOpacity
              style={styles.presetBtn}
              onPress={() => setApiUrl(defaultLanUrl)}
            >
              <Text style={styles.presetText}>LAN PC (3000)</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={styles.presetBtn}
            onPress={() => setApiUrl('http://localhost:3000/api')}
          >
            <Text style={styles.presetText}>Localhost:3000</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.presetBtn}
            onPress={() => setApiUrl('https://ltdd2-4v4u.onrender.com/api')}
          >
            <Text style={styles.presetText}>Render Cloud</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Tên đăng nhập</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          placeholder="cudan1204"
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="123456"
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.loginBtn, loading && styles.disabledBtn]}
          onPress={() => onLogin(username, password)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.loginBtnText}>Đăng nhập hệ thống</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.hint}>
          Tài khoản mẫu: cudan1204 / 123456 · Hỗ trợ đồng bộ mỗi 3 giây
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  presetBtn: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  loginBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  disabledBtn: {
    opacity: 0.7,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  hint: {
    marginTop: 12,
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
  },
});

