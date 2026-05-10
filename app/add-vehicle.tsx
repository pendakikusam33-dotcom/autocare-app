import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../firebaseconfig';

export default function AddVehicleScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [plate, setPlate] = useState('');
  const [type, setType] = useState('Mobil'); 
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!name || !plate) {
      Alert.alert("Data Kosong", "Isi nama dan plat nomor kendaraan dulu ya!");
      return;
    }

    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("User tidak ditemukan, silakan login ulang.");

      // Proses simpan ke Firebase
      await addDoc(collection(db, "vehicles"), {
        userId: user.uid,
        vehicleName: name,
        plateNumber: plate.toUpperCase(),
        vehicleType: type,
        lastService: "Belum ada data", // Default untuk kendaraan baru
        createdAt: serverTimestamp()
      });

      // MATIKAN LOADING SEGERA setelah proses database selesai
      setLoading(false);

      Alert.alert(
        "Berhasil", 
        "Kendaraan kamu sudah terdaftar!", 
        [
          { 
            text: "Kembali", 
            onPress: () => router.replace('/(tabs)') // Force refresh ke Beranda
          }
        ]
      );
    } catch (error: any) {
      setLoading(false);
      console.error("Simpan Gagal:", error);
      Alert.alert("Gagal Simpan", "Terjadi kesalahan saat menghubungi server.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000A4D" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tambah Kendaraan</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Pilih Jenis Kendaraan</Text>
        <View style={styles.typeRow}>
          {/* Opsi Mobil */}
          <TouchableOpacity 
            style={[styles.typeCard, type === 'Mobil' && styles.selectedCard]} 
            onPress={() => setType('Mobil')}
          >
            <Ionicons name="car-sport" size={35} color={type === 'Mobil' ? '#fff' : '#000A4D'} />
            <Text style={[styles.typeText, type === 'Mobil' && styles.selectedText]}>Mobil</Text>
          </TouchableOpacity>

          {/* Opsi Motor */}
          <TouchableOpacity 
            style={[styles.typeCard, type === 'Motor' && styles.selectedCard]} 
            onPress={() => setType('Motor')}
          >
            <MaterialCommunityIcons name="motorbike" size={35} color={type === 'Motor' ? '#fff' : '#000A4D'} />
            <Text style={[styles.typeText, type === 'Motor' && styles.selectedText]}>Motor</Text>
          </TouchableOpacity>
        </View>

        {/* Input Nama Kendaraan */}
        <View style={styles.inputBox}>
          <Text style={styles.label}>Nama Kendaraan</Text>
          <TextInput 
            style={styles.input} 
            // PLACEHOLDER DINAMIS: Berubah sesuai pilihan Mobil/Motor
            placeholder={type === 'Mobil' ? "Contoh: Toyota Avanza" : "Contoh: Honda Vario"} 
            value={name}
            onChangeText={setName}
            placeholderTextColor="#999"
          />
        </View>

        {/* Input Nomor Plat */}
        <View style={styles.inputBox}>
          <Text style={styles.label}>Nomor Plat</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Contoh: Z 1234 AB" 
            value={plate}
            onChangeText={setPlate}
            autoCapitalize="characters" // Otomatis Huruf Besar
            placeholderTextColor="#999"
          />
        </View>
      </ScrollView>

      {/* FOOTER BUTTON */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.saveBtn, loading && { opacity: 0.7 }]} 
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Simpan Kendaraan</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  header: { 
    backgroundColor: '#000A4D', 
    height: 120, 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingTop: 40,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginLeft: 15 },
  content: { padding: 25 },
  label: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  typeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  typeCard: { 
    width: '48%', height: 110, backgroundColor: '#fff', 
    borderRadius: 20, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#EEE', elevation: 2
  },
  selectedCard: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  typeText: { marginTop: 8, fontWeight: 'bold', color: '#000A4D' },
  selectedText: { color: '#fff' },
  inputBox: { marginBottom: 20 },
  input: { 
    backgroundColor: '#fff', padding: 18, borderRadius: 15, 
    fontSize: 16, borderWidth: 1, borderColor: '#EEE', color: '#000'
  },
  footer: { padding: 25, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#EEE' },
  saveBtn: { 
    backgroundColor: '#007AFF', padding: 20, borderRadius: 15, 
    alignItems: 'center', elevation: 4 
  },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});