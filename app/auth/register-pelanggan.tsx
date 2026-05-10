import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { auth, db } from '../../firebaseconfig';

export default function RegisterPelangganScreen() {
  const router = useRouter();
  
  // State Form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  
  // UI State
  const [loading, setLoading] = useState(false);
  const [secureText, setSecureText] = useState(true);

  // --- FUNGSI VALIDASI PASSWORD (Teknik Regex) ---
  const isPasswordStrong = (pass: string) => {
    // Min 8 Karakter, 1 Huruf Besar, 1 Angka, 1 Simbol
    const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return regex.test(pass);
  };

  const handleRegister = async () => {
    // 1. Validasi Input Kosong
    if (!fullName || !email || !password) {
      Alert.alert("Input Kosong", "Nama, Email, dan Password wajib diisi.");
      return;
    }

    // 2. Validasi Kekuatan Password
    if (!isPasswordStrong(password)) {
      Alert.alert(
        "Password Terlalu Lemah",
        "Gunakan minimal 8 karakter dengan kombinasi huruf besar, angka, dan simbol unik (contoh: @$!%*?&)."
      );
      return;
    }

    setLoading(true);
    try {
      // 3. Buat Akun Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 4. Kirim Verifikasi Email
      await sendEmailVerification(user);

      // 5. Simpan ke Firestore
      await setDoc(doc(db, "users", user.uid), {
        name: fullName,
        email: email,
        phone: phone || '-',
        role: 'user',
        createdAt: new Date().toISOString()
      });

      Alert.alert(
        "Verifikasi Email", 
        "Link verifikasi telah dikirim ke " + email + ". Silakan cek inbox atau spam Anda sebelum login.",
        [{ text: "Mengerti", onPress: () => router.replace('/auth/login') }]
      );

    } catch (error: any) {
      let msg = "Gagal mendaftar.";
      if (error.code === 'auth/email-already-in-use') msg = "Email sudah digunakan.";
      if (error.code === 'auth/invalid-email') msg = "Format email salah.";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: '#EFF0F4' }}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={{ flex: 1 }}>
          <StatusBar barStyle="light-content" backgroundColor="#000A4D" />
          
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.title}>Daftar Pelanggan</Text>
            <Text style={styles.subtitle}>Mulai rawat kendaraan Anda dengan cerdas</Text>
          </View>

          <ScrollView 
            contentContainerStyle={styles.scrollContent} 
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nama Lengkap *</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Nama Anda" 
                value={fullName} 
                onChangeText={setFullName} 
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email *</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Email@gmail.com" 
                value={email} 
                onChangeText={setEmail} 
                keyboardType="email-address" 
                autoCapitalize="none" 
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nomor WhatsApp</Text>
              <TextInput 
                style={styles.input} 
                placeholder="0812xxxx" 
                value={phone} 
                onChangeText={setPhone} 
                keyboardType="phone-pad" 
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password *</Text>
              <View style={styles.passWrapper}>
                <TextInput 
                  style={{ flex: 1, padding: 18 }} 
                  placeholder="Buat password kuat" 
                  secureTextEntry={secureText} 
                  value={password} 
                  onChangeText={setPassword} 
                />
                <TouchableOpacity onPress={() => setSecureText(!secureText)} style={{ paddingRight: 15 }}>
                  <Ionicons name={secureText ? "eye-outline" : "eye-off-outline"} size={20} color="#999" />
                </TouchableOpacity>
              </View>
              {/* HINT UNTUK USER */}
              <Text style={styles.hintText}>
                Gunakan min. 8 karakter (Huruf Besar, Angka, & Simbol).
              </Text>
            </View>
          </ScrollView>

          <View style={styles.bottomArea}>
            <TouchableOpacity style={styles.btnRegister} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Daftar Sekarang</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { 
    height: 190, 
    backgroundColor: '#000A4D', 
    borderBottomLeftRadius: 40, 
    borderBottomRightRadius: 40, 
    paddingHorizontal: 25, 
    paddingTop: 50 
  },
  backBtn: { marginBottom: 15 },
  title: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  subtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 5 },
  scrollContent: { padding: 25 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  input: { backgroundColor: '#fff', padding: 18, borderRadius: 15, borderWidth: 1, borderColor: '#DDD', elevation: 2 },
  passWrapper: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#fff', 
    borderRadius: 15, 
    borderWidth: 1, 
    borderColor: '#DDD', 
    elevation: 2 
  },
  hintText: { fontSize: 11, color: '#888', marginTop: 8, marginLeft: 5 },
  bottomArea: { paddingHorizontal: 25, paddingBottom: 40 },
  btnRegister: { backgroundColor: '#007AFF', padding: 20, borderRadius: 20, alignItems: 'center', elevation: 5 },
  btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});