import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore'; // IMPORT BARU limit
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, db } from '../firebaseconfig';

export default function ChatListScreen() {
  const router = useRouter();
  const user = auth.currentUser;
  
  const [chatRooms, setChatRooms] = useState<any[]>([]);
  const [lastMessages, setLastMessages] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(true);

  // --- 1. AMBIL DAFTAR CHAT (ORDERAN) ---
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "bookings"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(q, (snap) => {
      const allBookings = snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));

      const uniqueBengkels: any[] = [];
      const bengkelMap = new Map();

      allBookings.forEach(booking => {
        if (!bengkelMap.has(booking.bengkelId)) {
          bengkelMap.set(booking.bengkelId, true);
          uniqueBengkels.push(booking);
        }
      });

      setChatRooms(uniqueBengkels);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  // --- 2. AMBIL 1 PESAN TERAKHIR TIAP ROOM ---
  useEffect(() => {
    if (chatRooms.length === 0) return;
    const unsubs: any[] = [];

    chatRooms.forEach(room => {
      const shopeeChatId = `${user?.uid}_${room.bengkelId}`;
      const qMsg = query(
        collection(db, "chats", shopeeChatId, "messages"),
        orderBy("createdAt", "desc"),
        limit(1)
      );

      const unsub = onSnapshot(qMsg, (snap) => {
        if (!snap.empty) {
          const msgData = snap.docs[0].data();
          let textToShow = msgData.text || (msgData.image ? '📷 Foto' : '');
          setLastMessages(prev => ({...prev, [shopeeChatId]: textToShow}));
        }
      });
      unsubs.push(unsub);
    });

    return () => {
      unsubs.forEach(unsub => unsub());
    };
  }, [chatRooms]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.headerNavy}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pesan</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContainer}>
        {loading ? (
          <ActivityIndicator color="#000051" style={{ marginTop: 30 }} />
        ) : chatRooms.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={60} color="#CCC" />
            <Text style={styles.emptyText}>Belum ada riwayat pesan.</Text>
            <Text style={styles.emptySub}>Pesan layanan bengkel untuk memulai obrolan.</Text>
          </View>
        ) : (
          chatRooms.map((room) => {
            const shopeeChatId = `${user?.uid}_${room.bengkelId}`;

            return (
              <TouchableOpacity 
                key={room.id} 
                style={styles.chatCard}
                onPress={() => router.push({
                  pathname: '/chat', 
                  params: { id: shopeeChatId, name: room.bengkelName || 'Bengkel' }
                } as any)}
              >
                <View style={styles.avatarBox}>
                  <Text style={styles.avatarText}>
                    {(room.bengkelName || 'B').charAt(0).toUpperCase()}
                  </Text>
                  <View style={styles.onlineDot} />
                </View>

                <View style={styles.chatInfo}>
                  <View style={styles.chatHeader}>
                    <Text style={styles.bengkelName} numberOfLines={1}>
                      {room.bengkelName || 'Nama Bengkel'}
                    </Text>
                  </View>
                  <Text style={styles.serviceText} numberOfLines={1}>
                    Terakhir order: {room.serviceName}
                  </Text>
                  <View style={styles.statusRow}>
                    {/* TAMPILKAN PESAN TERAKHIR DI SINI */}
                    <Text style={styles.lastMsgText} numberOfLines={1}>
                      {lastMessages[shopeeChatId] || "Mulai obrolan..."}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerNavy: { backgroundColor: '#000051', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 18, borderBottomLeftRadius: 25, borderBottomRightRadius: 25, elevation: 4 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { color: '#FFF', fontSize: 20, fontWeight: 'bold' },
  listContainer: { paddingTop: 10 },
  chatCard: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  avatarBox: { width: 55, height: 55, borderRadius: 27.5, backgroundColor: '#E6F2FF', justifyContent: 'center', alignItems: 'center', marginRight: 15, position: 'relative' },
  avatarText: { fontSize: 22, fontWeight: 'bold', color: '#0084FF' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#4CAF50', borderWidth: 2, borderColor: '#FFF' },
  chatInfo: { flex: 1 },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  bengkelName: { fontSize: 16, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
  serviceText: { fontSize: 13, color: '#555', marginBottom: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lastMsgText: { fontSize: 13, color: '#888', fontStyle: 'italic' },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 80 },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: '#555', marginTop: 15 },
  emptySub: { fontSize: 14, color: '#888', marginTop: 5 }
});