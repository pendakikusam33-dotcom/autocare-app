import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  LayoutAnimation,
  Linking,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View
} from 'react-native';
// Pastikan path firebase config lu bener
import { auth, db } from '../firebaseconfig';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function CustomerServiceScreen() {
  const router = useRouter();
  const user = auth.currentUser;
  
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // --- STATE BARU UNTUK DATA REFUND ---
  const [refundOrders, setRefundOrders] = useState<any[]>([]);

  // --- AMBIL DATA PESANAN YANG BATAL/DITOLAK DARI FIRESTORE ---
  useEffect(() => {
    if (!user) return;

    // Cari pesanan milik user ini yang statusnya Ditolak atau Dibatalkan
    const q = query(
      collection(db, "bookings"),
      where("userId", "==", user.uid),
      where("status", "in", ["Ditolak", "Dibatalkan"])
    );

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() as any }));
      // Urutkan dari yang paling baru
      data.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.bookingDate || 0).getTime();
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.bookingDate || 0).getTime();
        return timeB - timeA; 
      });
      setRefundOrders(data);
    });

    return () => unsub();
  }, [user]);

  // --- DATA FAQ ---
  const faqs = [
    { id: '1', question: 'Bagaimana cara membatalkan pesanan?', answer: 'Pesanan hanya dapat dibatalkan jika status masih "Menunggu". Hubungi CS kami melalui WhatsApp jika pesanan sudah diproses.' },
    { id: '2', question: 'Apakah bisa refund jika bengkel tidak datang?', answer: 'Tentu saja! Jika bengkel batal sepihak, saldo Anda 100% aman dan akan dikembalikan. Pantau statusnya di menu Status Pengembalian Dana.' },
    { id: '3', question: 'Bagaimana sistem pembayaran di Autocare?', answer: 'Kami mendukung pembayaran melalui Saldo Aplikasi dan e-wallet. Semua transaksi dilindungi oleh sistem keamanan kami.' },
    { id: '4', question: 'Berapa lama proses Refund?', answer: 'Proses pengembalian dana ke saldo aplikasi memakan waktu maksimal 1x24 jam kerja setelah pesanan dibatalkan/ditolak.' }
  ];

  const toggleExpand = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(expandedId === id ? null : id);
  };

  const handleWhatsApp = () => {
    const adminPhone = '6281234567890'; 
    const message = 'Halo Admin Autocare, saya ingin menanyakan status refund untuk pesanan saya.';
    Linking.openURL(`https://wa.me/${adminPhone}?text=${encodeURIComponent(message)}`);
  };

  const handleEmail = () => {
    Linking.openURL('mailto:support@autocare.com?subject=Bantuan%20Refund%20Autocare');
  };

  // Fungsi bikin ID rapih
  const generateOrderID = (docId: string) => {
    return `TRX-${docId ? docId.substring(0, 6).toUpperCase() : '000000'}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000051" />
      
      {/* HEADER */}
      <View style={styles.headerNavy}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pusat Bantuan</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* BANNER ILUSTRASI */}
        <View style={styles.bannerBox}>
          <Ionicons name="headset" size={60} color="#0084FF" />
          <Text style={styles.bannerTitle}>Halo, ada yang bisa dibantu?</Text>
          <Text style={styles.bannerSub}>
            Pantau status pengembalian dana Anda, baca FAQ, atau hubungi CS kami.
          </Text>
        </View>

        {/* SECTION KONTAK CEPAT */}
        <Text style={styles.sectionTitle}>Hubungi Kami</Text>
        <View style={styles.contactRow}>
          <TouchableOpacity style={[styles.contactCard, { backgroundColor: '#E8F5E9' }]} onPress={handleWhatsApp}>
            <Ionicons name="logo-whatsapp" size={32} color="#4CAF50" />
            <Text style={[styles.contactText, { color: '#2E7D32' }]}>WhatsApp CS</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.contactCard, { backgroundColor: '#E6F2FF' }]} onPress={handleEmail}>
            <Ionicons name="mail" size={32} color="#0084FF" />
            <Text style={[styles.contactText, { color: '#0056b3' }]}>Kirim Email</Text>
          </TouchableOpacity>
        </View>

        {/* --- SECTION BARU: STATUS REFUND TRACKING --- */}
        <Text style={[styles.sectionTitle, { marginTop: 30 }]}>Status Pengembalian Dana</Text>
        
        {refundOrders.length === 0 ? (
          <View style={styles.emptyRefundBox}>
            <Ionicons name="wallet-outline" size={30} color="#CCC" />
            <Text style={styles.emptyRefundText}>Tidak ada pengajuan refund saat ini.</Text>
          </View>
        ) : (
          refundOrders.map((order) => {
            // Tentukan status refund (default Menunggu)
            const currentRefundStatus = order.refundStatus || 'Menunggu';
            
            // Tentukan warna berdasarkan status
            let badgeBg = '#FFF3E0'; // Menunggu (Orange)
            let badgeColor = '#E65100';
            
            if (currentRefundStatus === 'Diproses') {
              badgeBg = '#E3F2FD'; // Diproses (Biru)
              badgeColor = '#1976D2';
            } else if (currentRefundStatus === 'Selesai') {
              badgeBg = '#E8F5E9'; // Selesai (Hijau)
              badgeColor = '#2E7D32';
            }

            return (
              <View key={order.id} style={styles.refundCard}>
                <View style={styles.refundHeader}>
                  <Text style={styles.refundOrderId}>{generateOrderID(order.id)}</Text>
                  <View style={[styles.refundBadge, { backgroundColor: badgeBg }]}>
                    <Text style={[styles.refundBadgeText, { color: badgeColor }]}>
                      {currentRefundStatus}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.refundBody}>
                  <View>
                    <Text style={styles.refundBengkel}>{order.bengkelName}</Text>
                    <Text style={styles.refundDate}>{order.bookingDate}</Text>
                  </View>
                  <Text style={styles.refundAmount}>
                    Rp {order.totalPrice?.toLocaleString('id-ID') || 0}
                  </Text>
                </View>
                
                {/* Progress Bar Visual (Opsional tapi bikin keren) */}
                <View style={styles.progressContainer}>
                   <View style={[styles.progressBar, { width: currentRefundStatus === 'Selesai' ? '100%' : currentRefundStatus === 'Diproses' ? '50%' : '10%', backgroundColor: badgeColor }]} />
                </View>
              </View>
            );
          })
        )}

        {/* SECTION FAQ */}
        <Text style={[styles.sectionTitle, { marginTop: 30 }]}>Pertanyaan Umum (FAQ)</Text>
        <View style={styles.faqContainer}>
          {faqs.map((faq) => {
            const isExpanded = expandedId === faq.id;
            return (
              <TouchableOpacity 
                key={faq.id} 
                style={styles.faqCard} 
                activeOpacity={0.8}
                onPress={() => toggleExpand(faq.id)}
              >
                <View style={styles.faqHeader}>
                  <Text style={[styles.faqQuestion, isExpanded && { color: '#0084FF' }]}>
                    {faq.question}
                  </Text>
                  <Ionicons 
                    name={isExpanded ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color={isExpanded ? "#0084FF" : "#888"} 
                  />
                </View>
                
                {isExpanded && (
                  <View style={styles.faqAnswerBox}>
                    <Text style={styles.faqAnswer}>{faq.answer}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6F8' },
  headerNavy: { 
    backgroundColor: '#000051', 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    paddingVertical: 18, 
    borderBottomLeftRadius: 25, 
    borderBottomRightRadius: 25, 
    elevation: 4 
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { color: '#FFF', fontSize: 20, fontWeight: 'bold' },
  content: { padding: 20, paddingBottom: 50 },
  
  bannerBox: { backgroundColor: '#FFF', borderRadius: 20, padding: 25, alignItems: 'center', marginBottom: 25, elevation: 2 },
  bannerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginTop: 15, textAlign: 'center' },
  bannerSub: { fontSize: 13, color: '#777', textAlign: 'center', marginTop: 8, lineHeight: 20 },
  
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  
  contactRow: { flexDirection: 'row', justifyContent: 'space-between' },
  contactCard: { flex: 1, padding: 20, borderRadius: 15, alignItems: 'center', marginHorizontal: 5, elevation: 1 },
  contactText: { fontSize: 14, fontWeight: 'bold', marginTop: 10 },
  
  // --- STYLE BARU UNTUK TRACKING REFUND ---
  emptyRefundBox: { backgroundColor: '#FFF', padding: 25, borderRadius: 15, alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: '#DDD' },
  emptyRefundText: { color: '#999', marginTop: 10, fontSize: 13 },
  refundCard: { backgroundColor: '#FFF', padding: 18, borderRadius: 15, marginBottom: 12, elevation: 2 },
  refundHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingBottom: 12, marginBottom: 12 },
  refundOrderId: { fontWeight: 'bold', color: '#555', fontSize: 13 },
  refundBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  refundBadgeText: { fontSize: 11, fontWeight: 'bold' },
  refundBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refundBengkel: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  refundDate: { fontSize: 12, color: '#888', marginTop: 4 },
  refundAmount: { fontSize: 16, fontWeight: 'bold', color: '#000051' },
  progressContainer: { height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, marginTop: 15, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 2 },
  
  faqContainer: { backgroundColor: '#FFF', borderRadius: 15, overflow: 'hidden', elevation: 2 },
  faqCard: { borderBottomWidth: 1, borderBottomColor: '#F0F0F0', padding: 18 },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQuestion: { fontSize: 14, fontWeight: 'bold', color: '#444', flex: 1, paddingRight: 10 },
  faqAnswerBox: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F9F9F9' },
  faqAnswer: { fontSize: 13, color: '#666', lineHeight: 20 }
});