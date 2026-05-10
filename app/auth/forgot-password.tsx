import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// PENTING: Pastikan path import ini sesuai dengan lokasi firebaseconfig kamu
// Kalau file ini ada di app/auth/forgot-password.tsx, biasanya pakai '../../firebaseconfig'
import { auth } from '../../firebaseconfig';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert("Data Kosong", "Masukkan email Anda terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    try {
      // Ini fungsi sakti Firebase untuk kirim email reset password
      await sendPasswordResetEmail(auth, email);
      
      Alert.alert(
        "Email Terkirim! ✉️", 
        "Silakan cek kotak masuk atau folder spam email Anda untuk mereset password.",
        [{ text: "Kembali ke Login", onPress: () => router.back() }]
      );
    } catch (error: any) {
      let pesanError = "Gagal mengirim email. Pastikan koneksi internet stabil.";
      if (error.code === 'auth/user-not-found') pesanError = "Email tidak terdaftar di sistem kami.";
      if (error.code === 'auth/invalid-email') pesanError = "Format email tidak valid.";
      
      Alert.alert("Error", pesanError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Tombol Back */}
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={28} color="#000051" />
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={styles.title}>Lupa Password?</Text>
        <Text style={styles.subtitle}>
          Jangan khawatir! Masukkan email yang terdaftar, dan kami akan mengirimkan tautan untuk membuat password baru.
        </Text>

        <Text style={styles.label}>Email Anda</Text>
        <TextInput
          style={styles.input}
          placeholder="Masukkan email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TouchableOpacity 
          style={[styles.btnReset, isLoading && { backgroundColor: '#999' }]} 
          onPress={handleResetPassword}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.btnText}>Kirim Tautan Reset</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  backBtn: { padding: 20, marginTop: 10 },
  content: { paddingHorizontal: 25, marginTop: 10 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#000051', marginBottom: 10 },
  subtitle: { fontSize: 15, color: '#666', marginBottom: 40, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  input: { 
    backgroundColor: '#FFF', 
    padding: 15, 
    borderRadius: 15, 
    borderWidth: 1, 
    borderColor: '#E0E0E0', 
    marginBottom: 30,
    fontSize: 16,
    elevation: 1
  },
  btnReset: { 
    backgroundColor: '#007AFF', 
    padding: 16, 
    borderRadius: 15, 
    alignItems: 'center',
    elevation: 2
  },
  btnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});