import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseconfig';

export default function NotifikasiScreen() {
  const router = useRouter();
  const user = auth.currentUser;
  
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Pastikan user terbaca
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setLoading(false);
      return;
    }

    // Tarik data dari bookings
    const q = query(collection(db, "bookings"), where("userId", "==", currentUser.uid));
    
    const unsub = onSnapshot(q, (snap) => {
      // 1. Ambil mentahan datanya dulu
      let rawData = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // 2. Siapkan array untuk menampung notifikasi dinamis (Booking & Refund)
      let dynamicNotifs = [];

      rawData.forEach(data => {
        // A. Masukkan Notifikasi Booking (Bawaan Asli Lu)
        dynamicNotifs.push({
          id: data.id + '_booking', // Tambah suffix biar ID gak bentrok
          type: 'payment',
          title: 'Booking Servis Berhasil! 💸',
          desc: `Pesanan ${data.serviceName} senilai Rp ${Number(data.totalPrice || 0).toLocaleString('id-ID')} telah masuk. Bengkel akan segera memproses antreanmu.`,
          time: data.bookingDate || 'Baru saja',
          icon: 'checkmark-circle',
          color: '#4CAF50', // Hijau
          bgColor: '#E8F5E9',
          sortTime: data.createdAt?.seconds || 0 // Buat patokan ngurutin
        });

        // B. Masukkan Notifikasi REFUND (TAMBAHAN BARU)
        // Kalau status refund-nya udah "Selesai", bikin notif ekstra!
        if (data.refundStatus === 'Selesai') {
          dynamicNotifs.push({
            id: data.id + '_refund',
            type: 'refund',
            title: 'Saldo Dikembalikan! 💳',
            desc: `Dana sebesar Rp ${Number(data.totalPrice || 0).toLocaleString('id-ID')} dari pesanan batal di ${data.bengkelName || 'bengkel'} telah masuk ke saldo Anda.`,
            time: data.bookingDate || 'Baru saja',
            icon: 'wallet',
            color: '#0084FF', // Biru
            bgColor: '#E6F2FF',
            // Tambah +1 detik biar notif refund posisinya selalu di atas notif booking aslinya
            sortTime: (data.createdAt?.seconds || 0) + 1 
          });
        }
      });

      // 3. URUTKAN MANUAL NOTIFIKASI DINAMIS (Terbaru di atas)
      dynamicNotifs.sort((a, b) => b.sortTime - a.sortTime);

      // 4. Data Promo Statis (Bawaan Asli Lu)
      const promoNotif = [
        {
          id: 'promo1',
          type: 'promo',
          title: 'Promo Spesial Bulan Ini! 🎉',
          desc: 'Diskon 20% untuk Tune Up Mesin. Klaim sekarang sebelum kehabisan kuota promo!',
          time: 'Hari ini',
          icon: 'megaphone',
          color: '#FF9800',
          bgColor: '#FFF3E0'
        },
        {
          id: 'promo2',
          type: 'promo',
          title: 'Gratis Cuci Mobil 🚗',
          desc: 'Dapatkan layanan cuci body mobil gratis setiap melakukan Servis Berkala di bengkel mitra Autocare.',
          time: 'Kemarin',
          icon: 'gift',
          color: '#E91E63',
          bgColor: '#FCE4EC'
        }
      ];

      // 5. GABUNGKAN (Promo tetap di atas, lalu diikuti riwayat transaksi & refund)
      setNotifications([...promoNotif, ...dynamicNotifs]);
      setLoading(false);
    }, (error) => {
      console.log("Error fetch notifikasi:", error);
      setLoading(false);
    });

    return () => unsub();
  }, []); 

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.notifCard} activeOpacity={0.7}>
      <View style={[styles.iconBox, { backgroundColor: item.bgColor }]}>
        <Ionicons name={item.icon} size={28} color={item.color} />
      </View>
      <View style={styles.infoBox}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.timeText}>{item.time}</Text>
        </View>
        <Text style={styles.descText}>{item.desc}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifikasi</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color="#000051" />
          <Text style={{ marginTop: 10, color: '#888' }}>Memuat pemberitahuan...</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="notifications-off-outline" size={60} color="#CCC" />
              <Text style={styles.emptyText}>Belum ada notifikasi saat ini.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    paddingTop: 20,
    paddingBottom: 15,
    backgroundColor: '#FFF', 
    borderBottomWidth: 1, 
    borderColor: '#EEE' 
  },
  backBtn: { padding: 5 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  centerLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContainer: { padding: 20, paddingBottom: 40 },
  
  notifCard: { 
    flexDirection: 'row', 
    backgroundColor: '#FFF', 
    padding: 18, 
    borderRadius: 20, 
    marginBottom: 15, 
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  iconBox: { 
    width: 55, 
    height: 55, 
    borderRadius: 18, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 15 
  },
  infoBox: { flex: 1, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  title: { fontSize: 15, fontWeight: 'bold', color: '#333', flex: 1, paddingRight: 10 },
  timeText: { fontSize: 11, color: '#AAA', fontWeight: '500' },
  descText: { fontSize: 13, color: '#666', lineHeight: 18 },
  
  emptyBox: { alignItems: 'center', marginTop: 100 },
  emptyText: { marginTop: 15, color: '#999', fontSize: 14 }
});