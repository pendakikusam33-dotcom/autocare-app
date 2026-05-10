import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { sendEmailVerification, signInWithEmailAndPassword } from 'firebase/auth'; // Tambah sendEmailVerification
import { doc, getDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('Pelanggan');
  const [secureText, setSecureText] = useState(true);

  // --- STATE TERPISAH ---
  const [pelangganData, setPelangganData] = useState({ email: '', password: '' });
  const [bengkelData, setBengkelData] = useState({ email: '', password: '' });

  const currentEmail = selectedRole === 'Pelanggan' ? pelangganData.email : bengkelData.email;
  const currentPassword = selectedRole === 'Pelanggan' ? pelangganData.password : bengkelData.password;

  const handleInputChange = (field: 'email' | 'password', value: string) => {
    if (selectedRole === 'Pelanggan') {
      setPelangganData({ ...pelangganData, [field]: value });
    } else {
      setBengkelData({ ...bengkelData, [field]: value });
    }
  };

  const handleGoToRegister = () => {
    if (selectedRole === 'Bengkel') {
      router.push('/auth/register-bengkel' as any);
    } else {
      router.push('/auth/register-pelanggan' as any);
    }
  };

  const handleLogin = async () => {
    if (!currentEmail || !currentPassword) {
      Alert.alert("Input Kosong", "Silakan masukkan email dan password.");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, currentEmail, currentPassword);
      const user = userCredential.user;

      // --- FIX: GUARD VERIFIKASI EMAIL ---
      if (!user.emailVerified) {
        await auth.signOut(); // Tendang session
        setLoading(false);
        Alert.alert(
          "Email Belum Terverifikasi",
          "Silakan klik link verifikasi di Gmail Anda sebelum masuk.",
          [
            { 
              text: "Kirim Ulang", 
              onPress: () => sendEmailVerification(user).then(() => 
                Alert.alert("Berhasil", "Link verifikasi baru telah dikirim.")
              ) 
            },
            { text: "Oke", style: "cancel" }
          ]
        );
        return;
      }

      // --- CEK ROLE DI FIRESTORE ---
      const userDocRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(userDocRef);

      if (selectedRole === 'Bengkel') {
        if (docSnap.exists() && (docSnap.data().role === 'bengkel' || docSnap.data().role === 'Bengkel')) {
          router.replace('/bengkel-dashboard' as any);
        } else {
          await auth.signOut();
          Alert.alert("Akses Ditolak", "Akun Anda tidak terdaftar sebagai Bengkel.");
        }
      } else {
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      let msg = "Email atau Password salah.";
      if (error.code === 'auth/invalid-credential') msg = "Kredensial salah atau akun tidak ditemukan.";
      Alert.alert("Masuk Gagal", msg);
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
          
          {/* HEADER & TABS */}
          <View>
            <View style={styles.header}>
              <View style={styles.headerContent} >
                <View style={styles.logoContainer}>
                  <View style={styles.logoBox}>
                     <Ionicons name="car-sport" size={28} color="#007AFF" />
                  </View>
                  <Text style={styles.logoText}>AutoCare<Text style={styles.logoPlus}>+</Text></Text>
                </View>
                <Text style={styles.welcomeText}>Selamat Datang!</Text>
                <Text style={styles.subtitleText}>Masuk ke akun Anda</Text>
              </View>
            </View>

            <View style={styles.tabsContainer}>
              <View style={styles.tabsBackground}>
                <TouchableOpacity 
                  style={[styles.tabButton, selectedRole === 'Pelanggan' && styles.tabButtonActive]}
                  onPress={() => setSelectedRole('Pelanggan')}
                >
                  <Text style={[styles.tabText, selectedRole === 'Pelanggan' && styles.tabTextActive]}>Pelanggan</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.tabButton, selectedRole === 'Bengkel' && styles.tabButtonActive]}
                  onPress={() => setSelectedRole('Bengkel')}
                >
                  <Text style={[styles.tabText, selectedRole === 'Bengkel' && styles.tabTextActive]}>Bengkel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* FORM AREA */}
          <ScrollView 
            style={styles.formScroll} 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email {selectedRole === 'Bengkel' ? 'Bengkel' : 'Anda'}</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Masukkan email" 
                value={currentEmail}
                onChangeText={(text) => handleInputChange('email', text)}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput 
                  style={styles.passwordInput} 
                  placeholder="Masukkan password" 
                  value={currentPassword}
                  onChangeText={(text) => handleInputChange('password', text)}
                  secureTextEntry={secureText}
                  placeholderTextColor="#999"
                />
                <TouchableOpacity onPress={() => setSecureText(!secureText)} style={styles.eyeIcon}>
                  <Ionicons name={secureText ? "eye-outline" : "eye-off-outline"} size={22} color="#999" />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity 
  style={styles.forgotPasswordContainer}
  onPress={() => router.push('/auth/forgot-password' as any)} 
>
  <Text style={styles.forgotPasswordText}>Lupa Password?</Text>
</TouchableOpacity>
          </ScrollView>

          {/* BOTTOM CONTAINER */}
          <View style={styles.bottomContainer}>
            <TouchableOpacity 
              style={styles.buttonMasuk} 
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonMasukText}>Masuk</Text>
              )}
            </TouchableOpacity>

            <View style={styles.registerContainer}>
              <Text style={styles.registerNormalText}>Belum punya akun? </Text>
              <TouchableOpacity onPress={handleGoToRegister}>
                <Text style={styles.registerLinkText}>Daftar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { 
    height: 260, 
    backgroundColor: '#000A4D', 
    borderBottomLeftRadius: 40, 
    borderBottomRightRadius: 40,
    justifyContent: 'center', 
    paddingHorizontal: 25, 
  },
  headerContent: { marginTop: -20 },
  logoContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  logoBox: { backgroundColor: '#fff', padding: 8, borderRadius: 12, marginRight: 15 },
  logoText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  logoPlus: { color: '#007AFF', fontSize: 24, fontWeight: 'bold' },
  welcomeText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  subtitleText: { color: 'rgba(255,255,255,0.7)', fontSize: 16, marginTop: 5 },
  tabsContainer: { paddingHorizontal: 20, marginTop: -35, zIndex: 10 },
  tabsBackground: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20, padding: 6, elevation: 8 },
  tabButton: { flex: 1, paddingVertical: 15, borderRadius: 15, alignItems: 'center' },
  tabButtonActive: { backgroundColor: '#007AFF' },
  tabText: { color: '#AAA', fontWeight: 'bold', fontSize: 18 },
  tabTextActive: { color: '#fff' },
  formScroll: { flex: 1 },
  scrollContent: { 
    paddingHorizontal: 20, 
    paddingTop: 30, 
    paddingBottom: 40,
    flexGrow: 1,
  },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  input: { backgroundColor: '#fff', padding: 18, borderRadius: 20, fontSize: 16, borderWidth: 1, borderColor: '#DDD', elevation: 2 },
  passwordInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: '#DDD', elevation: 2 },
  passwordInput: { flex: 1, padding: 18, fontSize: 16 },
  eyeIcon: { paddingRight: 18 },
  forgotPasswordContainer: { alignSelf: 'flex-end', marginBottom: 20 },
  forgotPasswordText: { color: '#007AFF', fontWeight: 'bold' },
  bottomContainer: { paddingHorizontal: 25, paddingBottom: 40, paddingTop: 10, backgroundColor: '#EFF0F4' },
  buttonMasuk: { backgroundColor: '#007AFF', padding: 20, borderRadius: 20, alignItems: 'center', elevation: 5 },
  buttonMasukText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  registerContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 15 },
  registerNormalText: { color: '#888' },
  registerLinkText: { color: '#007AFF', fontWeight: 'bold' },
});