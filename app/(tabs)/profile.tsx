import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Modal,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, db } from '../../firebaseconfig';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const router = useRouter();
  const user = auth.currentUser;

  // --- STATE DATA PROFILE ---
  const [userName, setUserName] = useState('');
  const [phone, setPhone] = useState('-');
  const [address, setAddress] = useState('-');
  const [vehicleCount, setVehicleCount] = useState(0); 
  
  // States UI
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [isNotifOn, setIsNotifOn] = useState(true);
  
  // State Input Sementara
  const [tempName, setTempName] = useState('');
  const [tempPhone, setTempPhone] = useState('');
  const [tempAddress, setTempAddress] = useState('');

  useEffect(() => {
    if (!user) return;

    // 1. Ambil Data Profil User
    const fetchProfile = async () => {
      try {
        const docSnap = await getDoc(doc(db, "users", user.uid));
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserName(data.name || user.email?.split('@')[0]);
          setPhone(data.phone || '-');
          setAddress(data.address || '-');
        } else {
          setUserName(user.email?.split('@')[0] || 'User');
        }
      } catch (error) {
        console.error("Profile Fetch Error:", error);
      }
    };

    // 2. Ambil Jumlah Kendaraan Secara Real-time
    const vQuery = query(collection(db, "vehicles"), where("userId", "==", user.uid));
    const unsubscribeVehicles = onSnapshot(vQuery, (snapshot) => {
      setVehicleCount(snapshot.size); 
      setLoading(false);
    });

    fetchProfile();
    return () => unsubscribeVehicles();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setUpdating(true);
    try {
      await setDoc(doc(db, "users", user.uid), {
        name: tempName,
        phone: tempPhone,
        address: tempAddress,
        email: user.email,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      setUserName(tempName);
      setPhone(tempPhone);
      setAddress(tempAddress);
      setEditModalVisible(false);
      Alert.alert("Sukses", "Profil diperbarui!");
    } catch (error) {
      Alert.alert("Error", "Gagal menyimpan data.");
    } finally {
      setUpdating(false);
    }
  };

  const navigateToVehicles = () => {
    // Gunakan full path untuk memastikan Expo Router menemukan filenya
    router.push('/my-vehicle');
  };

  if (loading) {
    return (
      <View style={styles.loadingCenter}>
        <ActivityIndicator size="large" color="#00004D" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 50 }}>
        <StatusBar barStyle="light-content" />
        
        <View style={styles.header}>
          <View style={styles.profileHeaderRow}>
            <View style={styles.avatarBox}>
              <Text style={styles.avatarText}>{userName ? userName.charAt(0).toUpperCase() : 'U'}</Text>
            </View>
            <View style={styles.nameContainer}>
              <Text style={styles.userName}>{userName}</Text>
              <Text style={styles.userPhone}>{phone}</Text>
            </View>
          </View>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}><Ionicons name="mail-outline" size={18} color="#007AFF" /><Text style={styles.infoText}>{user?.email}</Text></View>
          <View style={styles.infoRow}><Ionicons name="call-outline" size={18} color="#007AFF" /><Text style={styles.infoText}>{phone}</Text></View>
          <View style={styles.infoRow}><Ionicons name="location-outline" size={18} color="#007AFF" /><Text style={styles.infoText} numberOfLines={2}>{address}</Text></View>
        </View>

        <View style={styles.menuContainer}>
          {/* Data Diri */}
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => { 
              setTempName(userName); 
              setTempPhone(phone); 
              setTempAddress(address); 
              setEditModalVisible(true); 
            }}
          >
            <View style={styles.menuIconBox}><Ionicons name="person-outline" size={24} color="#007AFF" /></View>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>Data Diri</Text>
              <Text style={styles.menuSub}>Ubah nama, email, dan telepon</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#CCC" />
          </TouchableOpacity>

          {/* Data Kendaraan - Link ke /my-vehicles */}
          <TouchableOpacity style={styles.menuItem} onPress={navigateToVehicles}>
            <View style={styles.menuIconBox}><Ionicons name="car-outline" size={24} color="#007AFF" /></View>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>Data Kendaraan</Text>
              <Text style={styles.menuSub}>{vehicleCount} kendaraan terdaftar</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#CCC" />
          </TouchableOpacity>

          {/* Pengaturan */}
          <TouchableOpacity style={styles.menuItem} onPress={() => setSettingsModalVisible(true)}>
            <View style={styles.menuIconBox}><Ionicons name="settings-outline" size={24} color="#007AFF" /></View>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>Pengaturan</Text>
              <Text style={styles.menuSub}>Keamanan, notifikasi, bantuan</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#CCC" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={() => signOut(auth).then(() => router.replace('/auth/login'))}>
            <Ionicons name="exit-outline" size={24} color="#FF3B30" />
            <Text style={styles.logoutText}>Keluar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* MODAL EDIT PROFIL */}
      <Modal animationType="fade" transparent={true} visible={editModalVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ubah Profil</Text>
            <TextInput style={styles.input} value={tempName} onChangeText={setTempName} placeholder="Nama" />
            <TextInput style={styles.input} value={tempPhone} onChangeText={setTempPhone} placeholder="Telepon" keyboardType="phone-pad" />
            <TextInput style={[styles.input, {height: 80}]} value={tempAddress} onChangeText={setTempAddress} placeholder="Alamat" multiline />
            <View style={styles.modalAction}>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}><Text style={{color:'#666', fontWeight: 'bold'}}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSave} disabled={updating}>
                {updating ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnSaveText}>Simpan</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL PENGATURAN */}
      <Modal animationType="slide" transparent={true} visible={settingsModalVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Pengaturan</Text>
              <TouchableOpacity onPress={() => setSettingsModalVisible(false)}>
                <Ionicons name="close" size={28} color="#000" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.settingRow}>
              <View>
                <Text style={styles.settingTitle}>Notifikasi</Text>
                <Text style={styles.settingSub}>Update status servis</Text>
              </View>
              <Switch value={isNotifOn} onValueChange={setIsNotifOn} trackColor={{ false: "#767577", true: "#007AFF" }} />
            </View>

            <TouchableOpacity style={styles.settingBtn} onPress={() => Alert.alert("Password", "Link reset dikirim ke email.")}>
              <Ionicons name="lock-closed-outline" size={20} color="#666" />
              <Text style={styles.settingBtnText}>Ganti Password</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingBtn} onPress={() => Alert.alert("Bantuan", "Hubungi support@autocare.com")}>
              <Ionicons name="help-circle-outline" size={20} color="#666" />
              <Text style={styles.settingBtnText}>Pusat Bantuan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  loadingCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8F9FB' },
  header: { backgroundColor: '#00004D', height: 180, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, paddingHorizontal: 25, justifyContent: 'center' },
  profileHeaderRow: { flexDirection: 'row', alignItems: 'center', marginTop: 15 },
  avatarBox: { width: 65, height: 65, borderRadius: 20, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', elevation: 3 },
  avatarText: { color: '#fff', fontSize: 26, fontWeight: 'bold' },
  nameContainer: { marginLeft: 18 },
  userName: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  userPhone: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 3 },
  infoCard: { backgroundColor: '#fff', marginHorizontal: 25, marginTop: -35, borderRadius: 20, padding: 18, elevation: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  infoText: { flex: 1, marginLeft: 10, color: '#666', fontSize: 13.5 },
  menuContainer: { paddingHorizontal: 25, marginTop: 25 },
  menuItem: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 18, marginBottom: 15, elevation: 2 },
  menuIconBox: { width: 35, alignItems: 'center' },
  menuContent: { flex: 1, marginLeft: 12 },
  menuTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  menuSub: { fontSize: 11.5, color: '#AAA', marginTop: 2 },
  logoutBtn: { backgroundColor: '#FFE5E5', flexDirection: 'row', alignItems: 'center', padding: 18, borderRadius: 18, marginTop: 10, borderWidth: 1, borderColor: '#FFCFCF' },
  logoutText: { marginLeft: 15, color: '#FF3B30', fontSize: 16, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40 },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#000A4D' },
  input: { backgroundColor: '#F0F2F5', padding: 15, borderRadius: 12, fontSize: 15, marginBottom: 10 },
  modalAction: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  btnSave: { backgroundColor: '#007AFF', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 12 },
  btnSaveText: { color: '#fff', fontWeight: 'bold' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  settingTitle: { fontSize: 16, fontWeight: 'bold' },
  settingSub: { fontSize: 12, color: '#AAA' },
  settingBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  settingBtnText: { marginLeft: 15, fontSize: 15, color: '#333' }
});