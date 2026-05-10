import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, doc, getDocs, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  LogBox,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../../firebaseconfig';

LogBox.ignoreLogs(['SafeAreaView has been deprecated']);

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const user = auth.currentUser;
  
  const [customerName, setCustomerName] = useState<string>('Memuat...');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [lastTransaction, setLastTransaction] = useState<any>(null);

  const [isRatingModalVisible, setRatingModalVisible] = useState<boolean>(false);
  const [starCount, setStarCount] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>('');
  const [isSubmittingRating, setIsSubmittingRating] = useState<boolean>(false);

  const [isRefundNotifVisible, setRefundNotifVisible] = useState<boolean>(false);

  // --- GEMBOK PENGAMAN HANYA UNTUK REFUND ---
  const hasShownRefundPopup = useRef(false);

  // 1. Ambil Nama Pelanggan
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setCustomerName(docSnap.data().name || user.displayName || 'Pelanggan');
      }
    });
    return () => unsub();
  }, [user]);

  // 2. Ambil Kendaraan
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "vehicles"), where("userId", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setVehicles(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, [user]);

  // 3. Ambil Transaksi (Fokus Tarik Data Saja)
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "bookings"), where("userId", "==", user.uid));
    
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        let allBookings = snap.docs.map(doc => ({ id: doc.id, ...doc.data() as any }));

        allBookings.sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.bookingDate || 0).getTime();
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.bookingDate || 0).getTime();
          return timeB - timeA; 
        });
        
        setLastTransaction(allBookings[0]);
      }
    });
    
    return () => unsub();
  }, [user]);

  // 4. LOGIKA AUTO-POPUP (HANYA UNTUK REFUND)
  useEffect(() => {
    if (!lastTransaction) return;

    if (lastTransaction.refundStatus === 'Selesai' && lastTransaction.isRefundNotified !== true) {
      if (!hasShownRefundPopup.current) {
        hasShownRefundPopup.current = true; // Langsung Gembok!
        
        // Update database langsung biar layar di background nggak ikut nembak
        const bookingRef = doc(db, "bookings", lastTransaction.id);
        updateDoc(bookingRef, { isRefundNotified: true }).catch(e => console.log(e));
        
        const timerRefund = setTimeout(() => {
          setRefundNotifVisible(true);
        }, 1000);

        return () => clearTimeout(timerRefund);
      }
    }
  }, [lastTransaction?.id, lastTransaction?.refundStatus]);

  // --- FUNGSI SUBMIT & SINKRONISASI RATING ---
  const submitRating = async () => {
    if (starCount === 0) {
      Alert.alert("Rating Dibutuhkan", "Pilih bintang dulu Bro.");
      return;
    }
    setIsSubmittingRating(true);
    try {
      // 1. Simpan rating ke tabel bookings
      const bookingRef = doc(db, "bookings", lastTransaction.id);
      await updateDoc(bookingRef, {
        rating: starCount,
        review: reviewText,
        isRated: true 
      });

      // 2. Kalkulasi ulang rating bengkel
      if (lastTransaction.bengkelId) {
        const qReviews = query(
          collection(db, "bookings"), 
          where("bengkelId", "==", lastTransaction.bengkelId), 
          where("isRated", "==", true)
        );
        const snap = await getDocs(qReviews);
        
        let totalStars = 0;
        let reviewCount = 0;
        
        snap.docs.forEach(d => {
          totalStars += (d.data().rating || 0);
          reviewCount += 1;
        });

        const isCurrentIncluded = snap.docs.find(d => d.id === lastTransaction.id);
        if (!isCurrentIncluded) {
          totalStars += starCount;
          reviewCount += 1;
        }

        const averageRating = (totalStars / reviewCount).toFixed(1);

        await updateDoc(doc(db, "users", lastTransaction.bengkelId), {
          rating: parseFloat(averageRating),
          totalReviews: reviewCount
        });
      }

      setRatingModalVisible(false); // Tutup modal setelah sukses
      Alert.alert("Terima Kasih", "Ulasan Anda sangat membantu.");
    } catch (e) { 
      Alert.alert("Gagal", "Gagal mengirim ulasan."); 
      console.log(e);
    } finally { 
      setIsSubmittingRating(false); 
    }
  };

  const closeRefundNotif = () => {
    setRefundNotifVisible(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000051" />
      
      <View style={styles.headerNavy}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greetText}>Selamat Datang!</Text>
            <Text style={styles.userName}>{String(customerName)}</Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/customer-service' as any)}>
              <Ionicons name="headset-outline" size={22} color="#FFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/chat-list' as any)}>
              <Ionicons name="chatbubbles-outline" size={22} color="#FFF" />
              <View style={styles.badgeRed} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/notifikasi' as any)}>
              <Ionicons name="notifications-outline" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.menuRow}>
          <TouchableOpacity style={styles.menuBox} onPress={() => router.push('/booking')}>
            <Ionicons name="calendar" size={32} color="#FFF" />
            <Text style={styles.menuLabel}>Booking{"\n"}Servis</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuBox} onPress={() => router.push('/riwayat')}>
            <Ionicons name="construct" size={32} color="#FFF" />
            <Text style={styles.menuLabel}>Servis{"\n"}Berkala</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.mainContent}>
        
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Kendaraan Saya</Text>
          <TouchableOpacity onPress={() => router.push('/add-vehicle')}>
            <Text style={styles.addText}>+ Tambah</Text>
          </TouchableOpacity>
        </View>

        {vehicles.length === 0 ? (
          <View style={styles.emptyBox}><Text style={styles.emptyText}>Belum ada kendaraan.</Text></View>
        ) : (
          vehicles.map((v) => (
            <View key={v.id} style={styles.carCard}>
              <View style={[styles.carIconBox, {backgroundColor: v.vehicleType === 'Mobil' ? '#1A0B80' : '#007AFF'}]}>
                <Ionicons name={v.vehicleType === 'Mobil' ? "car" : "bicycle"} size={24} color="#FFF" />
              </View>
              <View style={styles.carInfo}>
                <Text style={styles.carName}>{String(v.vehicleName)}</Text>
                <Text style={styles.carPlat}>{String(v.plateNumber)}</Text>
              </View>
            </View>
          ))
        )}

        <View style={[styles.sectionHeader, {marginTop: 20}]}>
          <Text style={styles.sectionTitle}>Transaksi Terbaru</Text>
          <TouchableOpacity onPress={() => router.push('/riwayat')}>
            <Text style={styles.addText}>Lihat semua</Text>
          </TouchableOpacity>
        </View>

        {lastTransaction ? (
          <View style={styles.transCard}>
            <TouchableOpacity 
              style={{flex:1}}
              onPress={() => router.push({ pathname: '/detail-pesanan' as any, params: { id: lastTransaction.id }})}
            >
              <Text style={styles.transTitle}>{String(lastTransaction.serviceName || 'Servis')}</Text>
              <Text style={styles.transSub}>{String(lastTransaction.bengkelName)}</Text>
              
              {lastTransaction.refundStatus && (
                <View style={[styles.refundBadge, { backgroundColor: lastTransaction.refundStatus === 'Selesai' ? '#E3F2FD' : '#FFF3E0' }]}>
                  <Text style={[styles.refundText, { color: lastTransaction.refundStatus === 'Selesai' ? '#1976D2' : '#E65100' }]}>
                    Refund: {String(lastTransaction.refundStatus)}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            
            <View style={{alignItems: 'flex-end'}}>
               <View style={[styles.badgeSelesai, { backgroundColor: lastTransaction.status === 'Ditolak' ? '#FFEBEE' : '#E8F5E9' }]}>
                 <Text style={[styles.badgeText, { color: lastTransaction.status === 'Ditolak' ? '#D32F2F' : '#4CAF50' }]}>
                   {String(lastTransaction.status)}
                 </Text>
               </View>
               <Text style={styles.priceText}>Rp {lastTransaction.totalPrice?.toLocaleString('id-ID')}</Text>
               
               {/* TOMBOL BERI ULASAN (Sekarang cuma ini satu-satunya cara buat buka rating) */}
               {lastTransaction.status?.toLowerCase() === 'selesai' && !lastTransaction.isRated && (
                 <TouchableOpacity style={styles.ratingBtn} onPress={() => setRatingModalVisible(true)}>
                   <Text style={styles.ratingBtnText}>⭐ Beri Ulasan</Text>
                 </TouchableOpacity>
               )}

               {lastTransaction.status?.toLowerCase() === 'selesai' && lastTransaction.isRated && (
                 <View style={styles.starsResultRow}>
                   {[1, 2, 3, 4, 5].map((s) => (
                     <Ionicons 
                       key={s} 
                       name={s <= (lastTransaction.rating || 0) ? "star" : "star-outline"} 
                       size={14} 
                       color="#FFD700" 
                     />
                   ))}
                 </View>
               )}
            </View>
          </View>
        ) : (
          <View style={styles.emptyBox}><Text style={styles.emptyText}>Belum ada transaksi.</Text></View>
        )}
      </ScrollView>

      {/* MODAL RATING */}
      <Modal animationType="fade" transparent visible={isRatingModalVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Beri Rating</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity key={s} onPress={() => setStarCount(s)}>
                  <Ionicons name={s <= starCount ? "star" : "star-outline"} size={40} color={s <= starCount ? "#FFD700" : "#CCC"} />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.inputReview} placeholder="Tulis ulasan..." multiline value={reviewText} onChangeText={setReviewText} />
            <View style={styles.modalAction}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setRatingModalVisible(false)}><Text style={styles.btnTextCancel}>Nanti</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSubmit} onPress={submitRating} disabled={isSubmittingRating}>
                {isSubmittingRating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnTextSubmit}>Kirim</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL NOTIFIKASI SALDO KEMBALI */}
      <Modal animationType="slide" transparent visible={isRefundNotifVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.iconCircle}>
              <Ionicons name="wallet" size={40} color="#007AFF" />
            </View>
            <Text style={styles.modalTitle}>Saldo Sudah Kembali!</Text>
            <Text style={styles.modalSubText}>
              Dana refund untuk pesanan di {lastTransaction?.bengkelName} sebesar Rp {lastTransaction?.totalPrice?.toLocaleString('id-ID')} sudah berhasil dikembalikan ke saldo Anda.
            </Text>
            <TouchableOpacity style={styles.btnFull} onPress={closeRefundNotif}>
              <Text style={styles.btnTextSubmit}>Siap, Mengerti</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  headerNavy: { backgroundColor: '#000051', paddingHorizontal: 25, paddingBottom: 40, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, paddingTop: 10 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  greetText: { color: 'rgba(255,255,255,0.7)', fontSize: 16 },
  userName: { color: '#FFF', fontSize: 24, fontWeight: 'bold' },
  headerIcons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { backgroundColor: 'rgba(255,255,255,0.15)', padding: 10, borderRadius: 15, marginRight: 8 },
  badgeRed: { position: 'absolute', top: 6, right: 6, width: 8, height: 8, backgroundColor: '#FF3B30', borderRadius: 4, borderWidth: 1, borderColor: '#000051' },
  menuRow: { flexDirection: 'row', justifyContent: 'space-between' },
  menuBox: { width: '48%', height: 90, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  menuLabel: { color: '#FFF', fontSize: 11, textAlign: 'center', marginTop: 8, fontWeight: 'bold' },
  mainContent: { padding: 25 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  addText: { color: '#007AFF', fontWeight: 'bold', fontSize: 14 },
  carCard: { backgroundColor: '#FFF', padding: 15, borderRadius: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 12, elevation: 2 },
  carIconBox: { width: 45, height: 45, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  carInfo: { marginLeft: 15 },
  carName: { fontSize: 15, fontWeight: 'bold' },
  carPlat: { fontSize: 12, color: '#AAA' },
  transCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 22, flexDirection: 'row', alignItems: 'center', elevation: 2 },
  transTitle: { fontSize: 14, fontWeight: 'bold' },
  transSub: { fontSize: 12, color: '#888', marginBottom: 5 },
  refundBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start', marginTop: 4 },
  refundText: { fontSize: 10, fontWeight: 'bold' },
  badgeSelesai: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginBottom: 5 },
  badgeText: { fontSize: 10, fontWeight: 'bold' },
  priceText: { fontWeight: 'bold', fontSize: 14, color: '#1A0B80' },
  ratingBtn: { backgroundColor: '#FFD700', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, marginTop: 8 },
  ratingBtnText: { fontSize: 10, fontWeight: 'bold', color: '#000051' },
  starsResultRow: { flexDirection: 'row', marginTop: 8 }, 
  emptyBox: { padding: 20, alignItems: 'center' },
  emptyText: { color: '#AAA' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#FFF', borderRadius: 30, padding: 25, alignItems: 'center' },
  iconCircle: { width: 80, height: 80, backgroundColor: '#E3F2FD', borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  modalSubText: { textAlign: 'center', color: '#666', marginBottom: 20, lineHeight: 20 },
  starsRow: { flexDirection: 'row', marginBottom: 20 },
  inputReview: { width: '100%', backgroundColor: '#F5F5F5', borderRadius: 15, padding: 15, height: 80, textAlignVertical: 'top', marginBottom: 20 },
  modalAction: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  btnCancel: { flex: 1, padding: 15, alignItems: 'center', borderRadius: 15, backgroundColor: '#EEE', marginRight: 10 },
  btnSubmit: { flex: 1, padding: 15, alignItems: 'center', borderRadius: 15, backgroundColor: '#007AFF' },
  btnFull: { width: '100%', padding: 15, alignItems: 'center', borderRadius: 15, backgroundColor: '#007AFF' },
  btnTextCancel: { color: '#888', fontWeight: 'bold' },
  btnTextSubmit: { color: '#FFF', fontWeight: 'bold' }
});