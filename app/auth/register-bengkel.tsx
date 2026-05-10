import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'; // Tambahkan sendEmailVerification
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

export default function RegisterBengkelScreen() {
  const router = useRouter();
  
  // STATE KHUSUS BISNIS BENGKEL
  const [bengkelName, setBengkelName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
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
    if (!bengkelName || !ownerName || !email || !password || !address) {
      Alert.alert("Data Kurang", "Nama Bengkel, Pemilik, dan Alamat wajib diisi untuk verifikasi mitra.");
      return;
    }

    // 2. Validasi Kekuatan Password
    if (!isPasswordStrong(password)) {
      Alert.alert(
        "Password Terlalu Lemah",
        "Demi keamanan akun bisnis, gunakan minimal 8 karakter dengan kombinasi huruf besar, angka, dan simbol unik."
      );
      return;
    }

    setLoading(true);
    try {
      // 3. Buat Akun Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 4. Kirim Verifikasi Email (Penting agar email bengkel valid)
      await sendEmailVerification(user);

      // 5. Simpan ke Firestore sebagai ROLE BENGKEL
      await setDoc(doc(db, "users", user.uid), {
        name: bengkelName,
        owner: ownerName,
        email: email,
        phone: phone || '-',
        address: address,
        role: 'bengkel',
        isVerified: false, 
        createdAt: new Date().toISOString()
      });

      Alert.alert(
        "Registrasi Berhasil", 
        "Link verifikasi telah dikirim ke " + email + ". Silakan verifikasi email Anda sebelum masuk ke Dashboard Bengkel.", 
        [{ text: "Mengerti", onPress: () => router.replace('/auth/login') }]
      );

    } catch (error: any) {
      let msg = "Terjadi kesalahan saat mendaftar.";
      if (error.code === 'auth/email-already-in-use') msg = "Email bisnis ini sudah terdaftar.";
      Alert.alert("Gagal", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: '#F0F2F5' }}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={{ flex: 1 }}>
          <StatusBar barStyle="light-content" backgroundColor="#000A4D" />
          
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerTitleRow}>
               <MaterialCommunityIcons name="store-cog" size={40} color="#007AFF" />
               <View style={{marginLeft: 15}}>
                  <Text style={styles.title}>Mitra Bengkel</Text>
                  <Text style={styles.subtitle}>Daftarkan bisnis bengkel Anda</Text>
               </View>
            </View>
          </View>

          <ScrollView 
            style={styles.formScroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nama Usaha Bengkel *</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Contoh: Bengkel Maju Jaya" 
                value={bengkelName}
                onChangeText={setBengkelName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nama Pemilik (Owner) *</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Nama Lengkap Pemilik" 
                value={ownerName}
                onChangeText={setOwnerName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Alamat Lengkap Bengkel *</Text>
              <TextInput 
                style={[styles.input, {height: 90, textAlignVertical: 'top'}]} 
                placeholder="Jl. Siliwangi No. XX, Tasikmalaya..." 
                value={address}
                onChangeText={setAddress}
                multiline
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Bisnis *</Text>
              <TextInput 
                style={styles.input} 
                placeholder="bengkel@email.com" 
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password *</Text>
              <View style={styles.passWrapper}>
                <TextInput 
                  style={{ flex: 1, padding: 16 }} 
                  placeholder="Buat password kuat" 
                  secureTextEntry={secureText} 
                  value={password} 
                  onChangeText={setPassword} 
                />
                <TouchableOpacity onPress={() => setSecureText(!secureText)} style={{ paddingRight: 15 }}>
                  <Ionicons name={secureText ? "eye-outline" : "eye-off-outline"} size={20} color="#999" />
                </TouchableOpacity>
              </View>
              <Text style={styles.hintText}>
                Gunakan min. 8 karakter (Huruf Besar, Angka, & Simbol).
              </Text>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.btnRegister} 
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Daftar Sebagai Mitra</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { height: 200, backgroundColor: '#000A4D', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, paddingHorizontal: 25, paddingTop: 50 },
  backBtn: { marginBottom: 10 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  title: { color: '#fff', fontSize: 26, fontWeight: 'bold' },
  subtitle: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },
  formScroll: { flex: 1 },
  scrollContent: { padding: 25 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  input: { backgroundColor: '#fff', padding: 16, borderRadius: 15, borderWidth: 1, borderColor: '#DDD', elevation: 2 },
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
  footer: { padding: 25, backgroundColor: '#F0F2F5' },
  btnRegister: { backgroundColor: '#007AFF', padding: 20, borderRadius: 20, alignItems: 'center', elevation: 5 },
  btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});