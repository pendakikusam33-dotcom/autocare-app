import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseconfig';

export default function RiwayatScreen() {
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // 1. AMBIL DATA REAL-TIME (Versi Fix)
  useEffect(() => {
    const currentUser = auth.currentUser; 
    
    if (!currentUser) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "bookings"),
      where("userId", "==", currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[]; 

      // 3. Sorting Manual (Proteksi Error)
      const sortedData = data.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });

      setRiwayat(sortedData);
      setLoading(false);
    }, (error) => {
      console.error("Firestore Error Riwayat:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth.currentUser]); 

  const getStatusBadge = (status: any) => {
    const s = String(status || '').toLowerCase().trim();

    switch (s) {
      case 'selesai':
        return { text: 'Selesai', bg: '#D4EDDA', color: '#155724' }; 
      case 'diterima':
      case 'diproses':
        return { text: 'Diproses', bg: '#CCE5FF', color: '#004085' }; 
      case 'ditolak':
        return { text: 'Ditolak', bg: '#F8D7DA', color: '#721C24' }; 
      case 'menunggu':
      default:
        return { text: 'Menunggu', bg: '#FFF3CD', color: '#856404' }; 
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const badge = getStatusBadge(item.status);
    const hargaFormat = item.totalPrice ? item.totalPrice.toLocaleString('id-ID') : '0';

    return (
      <TouchableOpacity 
        style={styles.card}
        onPress={() => router.push({
          pathname: '/detail-pesanan' as any,
          params: { id: item.id }
        })}
      >
        <View style={styles.cardHeader}>
          {/* Icon Box */}
          <View style={styles.iconBox}>
            <Ionicons name="construct" size={20} color="#FFF" />
          </View>
          
          <View style={styles.infoBox}>
            {/* Nama Servis & Badge Status */}
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={1}>
                {String(item.serviceName || 'Servis Kendaraan')}
              </Text>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.color }]}>
                  {String(badge.text)}
                </Text>
              </View>
            </View>
            
            {/* Info Bengkel */}
            <Text style={styles.bengkelName}>
              {String(item.bengkelName || 'Nama Bengkel')}
            </Text>

            {/* Info Kendaraan & Plat */}
            {!!item.vehicleName && (
              <Text style={styles.subText}>
                {String(item.vehicleName)} • {String(item.plateNumber || '')}
              </Text>
            )}
            
            <View style={styles.footerRow}>
              {/* Tanggal Booking */}
              <Text style={styles.dateText}>
                {String(item.bookingDate || 'Tanpa Tanggal')}
              </Text>
              
              {/* Harga Total */}
              <Text style={styles.priceText}>
                Rp {String(hargaFormat)}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <Text style={styles.headerTitle}>Riwayat Servis</Text>
        <Text style={styles.headerSubtitle}>Pantau status pengerjaan kendaraan anda</Text>
      </View>

      {loading ? (
        <View style={styles.centerMode}>
          <ActivityIndicator size="large" color="#1A0B80" />
          <Text style={styles.loadingText}>Memuat data...</Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {riwayat.length === 0 ? (
            <View style={styles.centerMode}>
              <Ionicons name="document-text-outline" size={60} color="#CCC" />
              <Text style={styles.emptyText}>Belum ada riwayat servis.</Text>
            </View>
          ) : (
            <FlatList
              data={riwayat}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  headerSection: {
    paddingTop: 60,
    paddingHorizontal: 25,
    paddingBottom: 20,
    backgroundColor: '#FFF',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1A0B80',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#666',
    marginTop: 5,
  },
  listContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row',
  },
  iconBox: {
    width: 44,
    height: 44,
    backgroundColor: '#1A0B80',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  infoBox: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  bengkelName: {
    fontSize: 14,
    color: '#444',
    marginTop: 2,
  },
  subText: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: '#EEE',
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  priceText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A0B80',
  },
  centerMode: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  emptyText: {
    marginTop: 15,
    color: '#999',
    fontSize: 16,
  }
});