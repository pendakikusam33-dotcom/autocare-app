import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, db } from '../firebaseconfig';

export default function MyVehiclesScreen() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  // 1. Ambil data kendaraan dari Firestore
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "vehicles"), where("userId", "==", user.uid));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setVehicles(list);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // 2. Fungsi Hapus Kendaraan
  const handleDelete = (id: string, name: string) => {
    Alert.alert("Hapus Kendaraan", `Yakin ingin menghapus ${name}?`, [
      { text: "Batal", style: "cancel" },
      { 
        text: "Hapus", 
        style: "destructive", 
        onPress: async () => {
          await deleteDoc(doc(db, "vehicles", id));
        } 
      }
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kendaraan Saya</Text>
        <TouchableOpacity onPress={() => router.push('/add-vehicle' as any)}>
          <Ionicons name="add-circle" size={32} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00004D" style={{ flex: 1 }} />
      ) : vehicles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="car-outline" size={100} color="#DDD" />
          <Text style={styles.emptyText}>Belum ada kendaraan terdaftar.</Text>
          <TouchableOpacity 
            style={styles.btnAddLarge} 
            onPress={() => router.push('/add-vehicle' as any)}
          >
            <Text style={styles.btnAddText}>Tambah Kendaraan</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.iconBox}>
                <Ionicons 
                  name={item.vehicleType === 'Mobil' ? "car-sport" : "bicycle"} 
                  size={30} 
                  color="#fff" 
                />
              </View>
              <View style={styles.infoCenter}>
                <Text style={styles.nameText}>{item.vehicleName}</Text>
                <Text style={styles.plateText}>{item.plateNumber} • {item.vehicleType}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item.id, item.vehicleName)}>
                <Ionicons name="trash-outline" size={24} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: '#fff'
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 15,
    flexDirection: 'row', alignItems: 'center', marginBottom: 15,
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5
  },
  iconBox: { 
    width: 55, height: 55, borderRadius: 15, 
    backgroundColor: '#00004D', justifyContent: 'center', alignItems: 'center' 
  },
  infoCenter: { flex: 1, marginLeft: 15 },
  nameText: { fontSize: 17, fontWeight: 'bold' },
  plateText: { fontSize: 13, color: '#999', marginTop: 2 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyText: { color: '#AAA', marginTop: 15, textAlign: 'center' },
  btnAddLarge: { 
    backgroundColor: '#007AFF', paddingHorizontal: 30, paddingVertical: 15, 
    borderRadius: 15, marginTop: 25 
  },
  btnAddText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});