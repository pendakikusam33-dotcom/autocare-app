import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../firebaseconfig';

export default function DetailPesananScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState(null); // Gak pake <any> lagi
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrderDetail = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, "bookings", id); // Gak pake 'as string' lagi
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setOrder({ id: docSnap.id, ...docSnap.data() });
        }
      } catch (error) {
        console.log("Error fetching order details:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrderDetail();
  }, [id]);

  const generateOrderID = (docId) => {
    return `TRX-${docId ? docId.substring(0, 6).toUpperCase() : '000000'}`;
  };

  if (loading) {
    return (
      <View style={styles.centerLoading}>
        <ActivityIndicator size="large" color="#000051" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.centerLoading}>
        <Text>Pesanan tidak ditemukan.</Text>
        <TouchableOpacity onPress={() => router.back()} style={{marginTop: 10}}>
          <Text style={{color: '#007AFF'}}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Pesanan</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.card}>
        <View style={styles.statusRow}>
          <Text style={styles.label}>Status</Text>
          {/* Dynamic Color: Merah kalo Ditolak, Hijau kalo Proses/Selesai */}
          <View style={[styles.badgeSelesai, { backgroundColor: order.status === 'Ditolak' ? '#FFEBEE' : '#E8F5E9' }]}>
            <Text style={[styles.badgeText, { color: order.status === 'Ditolak' ? '#D32F2F' : '#4CAF50' }]}>
              {order.status || 'Proses'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.label}>Order ID</Text>
          <Text style={styles.valueOrder}>{generateOrderID(order.id)}</Text>
        </View>

        {/* --- BAGIAN NAMA SERVIS (BISA BANYAK/ARRAY) --- */}
        <View style={[styles.infoRow, { alignItems: 'flex-start' }]}>
          <Text style={styles.label}>Nama Servis</Text>
          <View style={styles.serviceListContainer}>
            {Array.isArray(order.serviceName) ? (
              // Jika datanya array (multiple service)
              order.serviceName.map((item, index) => (
                <View key={index} style={styles.bulletRow}>
                  <Text style={styles.bulletPoint}>•</Text>
                  <Text style={styles.value}>{item}</Text>
                </View>
              ))
            ) : (
              // Jika datanya cuma 1 string biasa
              <Text style={styles.value}>{order.serviceName || 'Servis Kendaraan'}</Text>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Bengkel</Text>
          <Text style={styles.value}>{order.bengkelName || 'Autocare Partner'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Tanggal Booking</Text>
          <Text style={styles.value}>{order.bookingDate || '-'}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.totalLabel}>Total Biaya</Text>
          <Text style={styles.totalValue}>Rp {order.totalPrice?.toLocaleString('id-ID') || '0'}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  centerLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#EEE' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  card: { backgroundColor: '#FFF', margin: 20, padding: 20, borderRadius: 20, elevation: 3 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  label: { fontSize: 13, color: '#888' },
  badgeSelesai: { backgroundColor: '#E8F5E9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  badgeText: { color: '#4CAF50', fontSize: 12, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: 15 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  valueOrder: { fontSize: 14, fontWeight: 'bold', color: '#1A0B80' },
  value: { fontSize: 14, color: '#333', fontWeight: '500', textAlign: 'right' },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 18, fontWeight: 'bold', color: '#1A0B80' },
  
  // Style Tambahan untuk List Servis
  serviceListContainer: { flex: 1, alignItems: 'flex-end', paddingLeft: 20 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  bulletPoint: { color: '#888', marginRight: 6, fontSize: 14, lineHeight: 20 }
});