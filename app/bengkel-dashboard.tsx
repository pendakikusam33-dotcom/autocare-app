import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Dimensions,
  Image,
  Linking,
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
import { auth, db } from '../firebaseconfig';

const { width } = Dimensions.get('window');

export default function BengkelDashboard() {
  const router = useRouter();
  const user = auth.currentUser;
  const [saldo, setSaldo] = useState(0);

  // --- STATES NAMA ASLI PELANGGAN ---
  const [realCustomerNames, setRealCustomerNames] = useState<{ [key: string]: string }>({});

  // --- STATE DATA UTAMA ---
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [bengkelName, setBengkelName] = useState('Bengkel');
  const [bengkelAddress, setBengkelAddress] = useState('');
  const [bengkelDesc, setBengkelDesc] = useState('');
  
  const [inventory, setInventory] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]); 
  const [services, setServices] = useState<any[]>([]); 
  const [isOpen, setIsOpen] = useState(true);

  // --- STATE CHAT LIST & LAST MESSAGE ---
  const [chatList, setChatList] = useState<any[]>([]);
  const [lastMessages, setLastMessages] = useState<{ [key: string]: string }>({});

  // --- STATE FILTER ANTREAN ---
  const [antreanTab, setAntreanTab] = useState<'Aktif' | 'Riwayat'>('Aktif');

  // --- STATE FOTO & LOADING ---
  const [servicePhotos, setServicePhotos] = useState<{ [key: string]: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  
  // --- STATE MODAL STOK ---
  const [modalVisible, setModalVisible] = useState(false);
  const [editStokId, setEditStokId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemStock, setItemStock] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  
  // --- STATE MODAL LAYANAN ---
  const [serviceModalVisible, setServiceModalVisible] = useState(false);
  const [editServiceId, setEditServiceId] = useState<string | null>(null); 
  const [srvName, setSrvName] = useState('');
  const [srvTime, setSrvTime] = useState('');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvCategory, setSrvCategory] = useState('Motor');

  // --- STATE MODAL TARIK SALDO ---
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [wdMethod, setWdMethod] = useState<'Bank' | 'E-Wallet'>('Bank');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [wdTargetName, setWdTargetName] = useState('');
  const [wdAccountNum, setWdAccountNum] = useState('');

  // --- STATE MODAL PROFIL & ULASAN ---
  const [reviewsModal, setReviewsModal] = useState(false);
  const [profileModal, setProfileModal] = useState(false);

  // --- 1. HANDLING BACK BUTTON ---
  useEffect(() => {
    const backAction = () => {
      Alert.alert(
        "Keluar", 
        "Kembali ke halaman login?", 
        [
          { text: "Batal", style: "cancel" },
          { 
            text: "Ya", 
            onPress: async () => { 
              await auth.signOut(); 
              router.replace('/auth/login' as any); 
            } 
          }
        ]
      );
      return true;
    };
    const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
    return () => backHandler.remove();
  }, []);

  // --- 2. SYNC FIREBASE REAL-TIME ---
  useEffect(() => {
    if (!user) return;

    onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBengkelName(data.name || 'Bengkel');
        setBengkelAddress(data.address || '');
        setBengkelDesc(data.description || '');
        setIsOpen(data.isOpen ?? true);
        setSaldo(data.saldo || 0);
      }
    });

    const qStock = query(collection(db, "inventory"), where("bengkelId", "==", user.uid));
    onSnapshot(qStock, (snap) => {
      setInventory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const qTrans = query(collection(db, "transactions"), where("bengkelId", "==", user.uid), orderBy("createdAt", "desc"));
    onSnapshot(qTrans, (snap) => {
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const qServices = query(collection(db, "services"), where("bengkelId", "==", user.uid));
    onSnapshot(qServices, (snap) => {
      setServices(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const qBookings = query(collection(db, "bookings"), where("bengkelId", "==", user.uid), orderBy("createdAt", "desc"));
    const unsubBookings = onSnapshot(qBookings, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added" && change.doc.data().status === "Menunggu") {
          Alert.alert("Pesanan Baru! 🛠️", `Ada orderan baru masuk dari pelanggan!`);
        }
      });
      
      const bData = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
      setBookings(bData);

      const uniqueChats: any[] = [];
      const chatMap = new Map();
      bData.forEach((b: any) => {
        if (b.userId && !chatMap.has(b.userId)) {
          chatMap.set(b.userId, true);
          uniqueChats.push(b);
        }
      });
      setChatList(uniqueChats);

      bData.forEach(async (b: any) => {
        if (b.userId) {
          try {
            const userDocSnap = await getDoc(doc(db, "users", b.userId));
            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              if (userData.name) {
                setRealCustomerNames(prev => {
                  if (prev[b.id] !== userData.name) {
                    return { ...prev, [b.id]: userData.name };
                  }
                  return prev;
                });
              }
            }
          } catch (error) { 
            console.log(error); 
          }
        }
      });
    });

    return () => unsubBookings();
  }, [user]);

  // --- 2.5 SYNC PESAN TERAKHIR ALA WHATSAPP ---
  useEffect(() => {
    if (chatList.length === 0) return;
    const unsubs: any[] = [];

    chatList.forEach(room => {
      const shopeeChatId = `${room.userId}_${user?.uid}`;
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
  }, [chatList]);

  // --- KALKULASI DASHBOARD PINTAR & RATING ---
  const totalPcsStok = inventory.reduce((sum, item) => sum + (item.stock || 0), 0);
  const stokMenipisCount = inventory.filter(i => i.alert || i.stock <= 5).length;
  
  // FIX RATING: Ambil dari bookings yang isRated = true
  const ratedBookings = bookings.filter(b => b.isRated === true);
  const avgRating = ratedBookings.length > 0 
    ? (ratedBookings.reduce((sum, r) => sum + (r.rating || 5), 0) / ratedBookings.length).toFixed(1) 
    : "0.0";
    
  const antreanAktifCount = bookings.filter(b => b.status === "Menunggu" || b.status === "Diterima").length;

  const filteredBookings = bookings.filter(b => {
    if (antreanTab === 'Aktif') return b.status === 'Menunggu' || b.status === 'Diterima';
    return b.status === 'Selesai' || b.status === 'Ditolak';
  });

  // --- 3. FUNGSI GPS, KAMERA & PROFIL ---
  const setLokasiBengkel = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert("Izin Ditolak", "Mohon berikan izin lokasi.");
    try {
      let loc = await Location.getCurrentPositionAsync({});
      await updateDoc(doc(db, "users", user!.uid), { location: { lat: loc.coords.latitude, lng: loc.coords.longitude } });
      Alert.alert("Lokasi Terpasang! 📍");
    } catch (e) { 
      Alert.alert("Error GPS", "Gagal mendapatkan lokasi."); 
    }
  };

  const handleTakeFoto = async (id: string) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return Alert.alert("Izin Ditolak", "Izin kamera diperlukan.");
    
    let result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.5 });
    if (!result.canceled) {
      setServicePhotos(prev => ({ ...prev, [id]: result.assets[0].uri }));
    }
  };

  const handleSaveProfile = async () => {
    if (!bengkelName) return Alert.alert("Error", "Nama bengkel tidak boleh kosong");
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", user!.uid), { name: bengkelName, address: bengkelAddress, description: bengkelDesc });
      setProfileModal(false);
      Alert.alert("Berhasil", "Profil diperbarui!");
    } catch (e) { 
      Alert.alert("Error", "Gagal menyimpan profil"); 
    } finally { 
      setIsSaving(false); 
    }
  };

  // --- 4. LOGIKA PESANAN & POTONG STOK PINTAR ---
  const updateStatusPesanan = async (id: string, newStatus: string, orderData: any) => {
    try {
      if (!id) return;
      if (newStatus === "Selesai" && !servicePhotos[id]) {
        return Alert.alert("Foto Wajib", "Ambil foto plat nomor kendaraan untuk klaim saldo.");
      }

      setIsSaving(true);
      const bookingRef = doc(db, "bookings", id);
      await updateDoc(bookingRef, { status: newStatus });

      const rawPrice = orderData.totalPrice || 0;
      const validPrice = typeof rawPrice === 'number' ? rawPrice : parseInt(String(rawPrice).replace(/\D/g, ''), 10) || 0;
      const namaAsliPelanggan = realCustomerNames[id] || orderData.customerName || "Pelanggan";

      if (newStatus === "Diterima") {
        await addDoc(collection(db, "transactions"), {
          bengkelId: user?.uid,
          name: namaAsliPelanggan,
          desc: `Servis ${orderData.vehicleName}`,
          amount: `+Rp ${validPrice.toLocaleString('id-ID')}`,
          type: 'in',
          val: validPrice,
          createdAt: serverTimestamp(),
        });
      }

      if (newStatus === "Selesai") {
        await updateDoc(doc(db, "users", user!.uid), { saldo: increment(validPrice) });
        
        if (orderData.userId) {
          const today = new Date();
          const dStr = `${today.getDate()} ${['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'][today.getMonth()]} ${today.getFullYear()}`;
          if (orderData.vehicleId) {
            await updateDoc(doc(db, "vehicles", orderData.vehicleId), { lastService: dStr });
          } else {
            const qV = query(collection(db, "vehicles"), where("userId", "==", orderData.userId), where("vehicleName", "==", orderData.vehicleName));
            const snp = await getDocs(qV);
            if (!snp.empty) await updateDoc(doc(db, "vehicles", snp.docs[0].id), { lastService: dStr });
          }
        }

        const namaServis = (orderData.serviceName || "").toLowerCase();
        let intiServis = namaServis.replace(/ganti|service|servis|pasang|cek|perbaikan/g, "").trim();

        const qStock = query(collection(db, "inventory"), where("bengkelId", "==", user?.uid));
        const snapStock = await getDocs(qStock);
        
        if (!snapStock.empty) {
          const itemYangCocok = snapStock.docs.find(d => {
            const namaBarang = (d.data().name || "").toLowerCase().trim();
            if (namaBarang === "") return false;
            if (namaServis.includes(namaBarang)) return true;
            if (intiServis !== "" && namaBarang.includes(intiServis)) return true;
            const kataKataServis = intiServis.split(" ").filter((k: string) => k.length >= 3);
            return kataKataServis.some((kata: string) => namaBarang.includes(kata));
          });
          
          if (itemYangCocok) {
            const currentStock = itemYangCocok.data().stock;
            if (currentStock > 0) {
              await updateDoc(doc(db, "inventory", itemYangCocok.id), { 
                stock: increment(-1), 
                alert: (currentStock - 1) <= 5 
              });
            }
          }
        }
      }
      Alert.alert("Berhasil", `Pesanan telah ${newStatus}`);
    } catch (e) { 
      Alert.alert("Error update", "Gagal memperbarui pesanan."); 
    } finally { 
      setIsSaving(false); 
    }
  };

  const toggleBengkel = async () => {
    if (!user) return;
    try {
      const newStatus = !isOpen;
      setIsOpen(newStatus);
      await updateDoc(doc(db, "users", user.uid), { isOpen: newStatus });
    } catch (e) { 
      Alert.alert("Error status", "Gagal merubah operasional bengkel."); 
    }
  };

  // --- 5. LOGIKA SIMPAN & EDIT STOK ---
  const openAddStokModal = () => {
    setEditStokId(null);
    setItemName('');
    setItemStock('');
    setItemPrice('');
    setModalVisible(true);
  };

  const openEditStokModal = (item: any) => {
    setEditStokId(item.id);
    setItemName(item.name);
    setItemStock(item.stock.toString());
    setItemPrice(item.price.toString());
    setModalVisible(true);
  };

  const handleSaveStok = async () => {
    if (!itemName || !itemStock || !itemPrice) return Alert.alert("Lengkapi Data", "Pastikan semua kolom terisi.");
    setIsSaving(true);
    try {
      const sNum = parseInt(itemStock);
      const pNum = parseInt(itemPrice);
      
      if (editStokId) {
        // Karena stok dan harga gak bisa diedit, kita cuma update nama aja!
        await updateDoc(doc(db, "inventory", editStokId), { name: itemName });
        Alert.alert("Berhasil", "Nama barang berhasil diperbarui!");
      } else {
        const tCost = sNum * pNum;
        await addDoc(collection(db, "inventory"), { 
          bengkelId: user?.uid, 
          name: itemName, 
          stock: sNum, 
          price: pNum.toString(), 
          alert: sNum <= 5, 
          createdAt: serverTimestamp() 
        });
        
        await addDoc(collection(db, "transactions"), { 
          bengkelId: user?.uid, 
          name: 'Supplier', 
          desc: `Beli Stok: ${itemName}`, 
          amount: `-Rp ${tCost.toLocaleString('id-ID')}`, 
          type: 'out', 
          val: tCost, 
          createdAt: serverTimestamp() 
        });
        Alert.alert("Berhasil", "Stok baru ditambahkan!");
      }
      setModalVisible(false); 
      setEditStokId(null); 
      setItemName(''); 
      setItemStock(''); 
      setItemPrice('');
    } catch (e) { 
      Alert.alert("Error", "Gagal menyimpan stok gudang."); 
    } finally { 
      setIsSaving(false); 
    }
  };

  const handleDeleteStok = (id: string, name: string) => {
    Alert.alert("Hapus?", `Yakin ingin menghapus ${name}?`, [
      { text: "Batal", style: "cancel" }, 
      { text: "Hapus", style: "destructive", onPress: async () => await deleteDoc(doc(db, "inventory", id)) }
    ]);
  };

  // --- 6. LOGIKA SIMPAN & EDIT LAYANAN ---
  const openAddServiceModal = () => {
    setEditServiceId(null);
    setSrvName('');
    setSrvTime('');
    setSrvPrice('');
    setSrvCategory('Motor');
    setServiceModalVisible(true);
  };

  const openEditServiceModal = (item: any) => {
    setEditServiceId(item.id);
    setSrvName(item.name);
    setSrvTime(item.time);
    setSrvPrice(item.price.toString());
    setSrvCategory(item.category || 'Motor');
    setServiceModalVisible(true);
  };

  const handleSaveService = async () => {
    if (!srvName || !srvTime || !srvPrice) return Alert.alert("Lengkapi Data", "Pastikan semua kolom layanan terisi.");
    setIsSaving(true);
    try {
      if (editServiceId) {
        await updateDoc(doc(db, "services", editServiceId), { name: srvName, time: srvTime, price: parseInt(srvPrice), category: srvCategory });
        Alert.alert("Berhasil", "Layanan diperbarui!");
      } else {
        await addDoc(collection(db, "services"), { bengkelId: user?.uid, name: srvName, time: srvTime, price: parseInt(srvPrice), category: srvCategory, createdAt: serverTimestamp() });
      }
      setServiceModalVisible(false); 
      setEditServiceId(null); 
      setSrvName(''); 
      setSrvTime(''); 
      setSrvPrice('');
    } catch (e) { 
      Alert.alert("Error", "Gagal menyimpan layanan bengkel."); 
    } finally { 
      setIsSaving(false); 
    }
  };

  const handleDeleteService = (id: string, name: string) => {
    Alert.alert("Hapus?", `Yakin ingin menghapus layanan ${name}?`, [
      { text: "Batal", style: "cancel" }, 
      { text: "Hapus", style: "destructive", onPress: async () => await deleteDoc(doc(db, "services", id)) }
    ]);
  };

  // --- 7. LOGIKA TARIK SALDO ---
  const handleWithdraw = async () => {
    if (!withdrawAmount || !wdTargetName || !wdAccountNum) return Alert.alert("Error", "Lengkapi semua data penarikan.");
    const amount = parseInt(withdrawAmount);
    if (amount < 10000) return Alert.alert("Peringatan", "Minimal penarikan Rp 10.000");
    if (amount > saldo) return Alert.alert("Peringatan", "Saldo pendapatan tidak cukup.");

    try {
      setIsSaving(true);
      await addDoc(collection(db, "withdrawals"), { bengkelId: user?.uid, method: wdMethod, target: wdTargetName, account: wdAccountNum, amount, status: 'success', createdAt: serverTimestamp() });
      await addDoc(collection(db, "transactions"), { bengkelId: user?.uid, name: 'Tarik Saldo', desc: `${wdMethod}: ${wdTargetName}`, amount: `-Rp ${amount.toLocaleString('id-ID')}`, type: 'out', val: amount, createdAt: serverTimestamp() });
      await updateDoc(doc(db, "users", user!.uid), { saldo: increment(-amount) });
      Alert.alert("Berhasil ✅", "Dana penarikan sedang diproses.");
      setWithdrawModal(false); setWithdrawAmount(''); setWdTargetName(''); setWdAccountNum('');
    } catch (e) { 
      Alert.alert("Gagal", "Terjadi kesalahan saat menarik saldo."); 
    } finally { 
      setIsSaving(false); 
    }
  };
const hubungiCS = () => {
    const noAdmin = "628123456789"; // <-- GANTI PAKE NOMOR WA LU (Awali dengan 62)
    const pesan = "Halo Admin Autocare, saya dari bengkel mitra ingin meminta bantuan...";
    Linking.openURL(`https://wa.me/${noAdmin}?text=${encodeURIComponent(pesan)}`);
  };
  // --- RENDERING TAMPILAN DASHBOARD ---
  const renderDashboard = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.headerBlue}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerLabel}>Halo Admin,</Text>
            <Text style={styles.bengkelTitleText}>{bengkelName}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity style={[styles.notifBtn, { marginRight: 10 }]} onPress={() => setProfileModal(true)}>
              <Ionicons name="settings-outline" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.notifBtn, { marginRight: 10 }]} onPress={setLokasiBengkel}>
              <Ionicons name="location-outline" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.notifBtn, { marginRight: 10 }]} onPress={hubungiCS}>
              <Ionicons name="headset-outline" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.notifBtn} onPress={() => auth.signOut().then(() => router.replace('/auth/login' as any))}>
              <Ionicons name="log-out-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.statsFloating}>
          <View style={styles.statBox}>
            <Ionicons name="build" size={24} color="#0084FF" />
            <Text style={styles.statValBox}>{antreanAktifCount}</Text>
            <Text style={styles.statLabelBox}>Antrean Aktif</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="cube" size={24} color={stokMenipisCount > 0 ? "#FF3B30" : "#FF9800"} />
            <Text style={[styles.statValBox, stokMenipisCount > 0 && { color: '#FF3B30' }]}>{totalPcsStok}</Text>
            <Text style={styles.statLabelBox}>{stokMenipisCount > 0 ? `${stokMenipisCount} Menipis!` : 'Total Stok'}</Text>
          </View>
          <TouchableOpacity style={styles.statBox} onPress={() => setReviewsModal(true)}>
            <Ionicons name="star" size={24} color="#FFD700" />
            <Text style={styles.statValBox}>{avgRating}</Text>
            <Text style={styles.statLabelBox}>Lihat Ulasan</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.operasionalBox}>
        <View>
          <Text style={styles.opTitle}>Status Operasional</Text>
          <Text style={{ marginTop: 4, color: isOpen ? '#4CAF50' : '#F44336', fontWeight: '600' }}>
            {isOpen ? 'BENGKEL BUKA' : 'BENGKEL TUTUP'}
          </Text>
        </View>
        <TouchableOpacity onPress={toggleBengkel} style={[styles.toggleBg, { backgroundColor: isOpen ? '#4CAF50' : '#DDD' }]}>
          <View style={[styles.toggleCircle, { alignSelf: isOpen ? 'flex-end' : 'flex-start' }]} />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: 25, marginVertical: 20 }}>
        <TouchableOpacity onPress={toggleBengkel} style={{ backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, width: '45%', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>BUKA BENGKEL</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={toggleBengkel} style={{ backgroundColor: '#F44336', padding: 15, borderRadius: 10, width: '45%', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>TUTUP BENGKEL</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.mainContent}>
        <Text style={styles.sectionTitle}>Aktivitas Terbaru</Text>
        <ScrollView showsVerticalScrollIndicator={false}>
          {bookings.slice(0, 5).map(item => (
            <View key={item.id} style={styles.orderCard}>
              <Text style={styles.custName}>{realCustomerNames[item.id] || item.customerName || "Pelanggan"}</Text>
              <Text style={styles.vehText}>{item.vehicleName} • {item.status}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );

  // --- RENDERING TAMPILAN ANTREAN ---
  const renderAntrean = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>Antrean Servis</Text>
      <View style={{ flexDirection: 'row', marginTop: 15, marginBottom: 5 }}>
        <TouchableOpacity onPress={() => setAntreanTab('Aktif')} style={[styles.filterTab, antreanTab === 'Aktif' && styles.filterTabActive]}>
          <Text style={[styles.filterTabText, antreanTab === 'Aktif' && styles.filterTextActive]}>Pesanan Aktif</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setAntreanTab('Riwayat')} style={[styles.filterTab, antreanTab === 'Riwayat' && styles.filterTabActive]}>
          <Text style={[styles.filterTabText, antreanTab === 'Riwayat' && styles.filterTextActive]}>Riwayat</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {filteredBookings.length === 0 ? (
          <Text style={{ textAlign: 'center', marginTop: 30, color: '#888' }}>Tidak ada pesanan.</Text>
        ) : filteredBookings.map(item => {
          const namaPelanggan = realCustomerNames[item.id] || item.customerName || "Pelanggan";
          const shopeeChatId = `${item.userId}_${user?.uid}`;

          return (
            <View key={item.id} style={styles.orderCard}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.custName}>{namaPelanggan}</Text>
                  <TouchableOpacity 
                    style={{ marginLeft: 10 }} 
                    onPress={() => router.push({ pathname: '/chat', params: { id: shopeeChatId, name: namaPelanggan } } as any)}
                  >
                    <Ionicons name="chatbubble-ellipses" size={22} color="#0084FF" />
                  </TouchableOpacity>
                </View>
                <Text style={{ color: '#007AFF', fontWeight: 'bold' }}>{item.bookingTime}</Text>
              </View>
              <Text style={styles.vehText}>{item.vehicleName} • {item.serviceName}</Text>
              
              <View style={{ marginTop: 15 }}>
                {item.status === "Menunggu" && (
                  <View style={styles.rowBetween}>
                    <TouchableOpacity style={styles.btnActionSmall} onPress={() => updateStatusPesanan(item.id, "Diterima", item)}>
                      <Text style={{ color: '#fff', fontWeight: 'bold' }}>Terima</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.btnActionSmall, { backgroundColor: '#FF3B30' }]} onPress={() => updateStatusPesanan(item.id, "Ditolak", item)}>
                      <Text style={{ color: '#fff', fontWeight: 'bold' }}>Tolak</Text>
                    </TouchableOpacity>
                  </View>
                )}
                
                {item.status === "Diterima" && (
                  <View>
                    <TouchableOpacity onPress={() => handleTakeFoto(item.id)} style={[styles.btnFoto, servicePhotos[item.id] && { backgroundColor: '#4CAF50' }]}>
                      <Ionicons name={servicePhotos[item.id] ? "checkmark-circle" : "camera"} size={20} color="#fff" />
                      <Text style={{ color: '#fff', marginLeft: 8, fontWeight: 'bold' }}>{servicePhotos[item.id] ? "Kendaraan Difoto" : "Ambil Foto Plat"}</Text>
                    </TouchableOpacity>
                    {servicePhotos[item.id] && <Image source={{ uri: servicePhotos[item.id] }} style={styles.previewImage} />}
                    <TouchableOpacity 
                      style={[styles.btnActionSmall, { backgroundColor: servicePhotos[item.id] ? '#000051' : '#CCC', width: '100%' }]} 
                      disabled={!servicePhotos[item.id] || isSaving} 
                      onPress={() => updateStatusPesanan(item.id, "Selesai", item)}
                    >
                      {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: 'bold', textAlign: 'center' }}>Selesaikan & Klaim</Text>}
                    </TouchableOpacity>
                  </View>
                )}
                
                {item.status === "Selesai" && (
                  <View style={styles.doneBadge}>
                    <Text style={styles.doneText}>Selesai & Saldo Masuk ✅</Text>
                  </View>
                )}
                
                {item.status === "Ditolak" && (
                  <View style={[styles.doneBadge, { backgroundColor: '#FFEBEE' }]}>
                    <Text style={[styles.doneText, { color: '#FF3B30' }]}>Pesanan Ditolak</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );

  // --- RENDERING TAMPILAN DAFTAR CHAT ---
  const renderChatList = () => {
    return (
      <View style={styles.pageContainer}>
        <Text style={styles.pageTitle}>Pesan Masuk</Text>
        <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 15 }}>
          {chatList.length === 0 ? (
            <Text style={{ textAlign: 'center', marginTop: 30, color: '#888' }}>Belum ada pesan dari pelanggan.</Text>
          ) : (
            chatList.map(room => {
              const namaPelanggan = realCustomerNames[room.id] || room.customerName || "Pelanggan";
              const shopeeChatId = `${room.userId}_${user?.uid}`;

              return (
                <TouchableOpacity key={room.id} style={styles.chatListCard} onPress={() => router.push({ pathname: '/chat', params: { id: shopeeChatId, name: namaPelanggan } } as any)}>
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>{namaPelanggan.charAt(0).toUpperCase()}</Text>
                    <View style={styles.onlineDot} />
                  </View>
                  <View style={styles.chatListInfo}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.chatListName} numberOfLines={1}>{namaPelanggan}</Text>
                      <Text style={styles.chatListTime}>{room.bookingDate}</Text>
                    </View>
                    <Text style={styles.chatListService} numberOfLines={1}>Kendaraan: {room.vehicleName}</Text>
                    <Text style={styles.chatListMsg} numberOfLines={1}>{lastMessages[shopeeChatId] || "Mulai obrolan..."}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    );
  };

  const renderLaporan = () => {
    return (
      <View style={styles.pageContainer}>
        <Text style={styles.pageTitle}>Keuangan</Text>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Saldo Pendapatan</Text>
          <View style={styles.summaryRow}>
             <Text style={styles.summaryValue}>Rp {saldo.toLocaleString('id-ID')}</Text>
          </View>
          <TouchableOpacity style={styles.btnWithdraw} onPress={() => setWithdrawModal(true)}>
            <Text style={{ color: '#fff', textAlign: 'center', fontWeight: 'bold' }}>Tarik Saldo</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitleSmall}>Riwayat Transaksi</Text>
        <ScrollView showsVerticalScrollIndicator={false}>
          {transactions.map(item => (
            <View key={item.id} style={styles.transCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.transName}>{item.name}</Text>
                <Text style={styles.transDesc}>{item.desc}</Text>
              </View>
              <Text style={[styles.transAmt, { color: item.type === 'in' ? '#4CAF50' : '#F44336' }]}>{item.amount}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderStok = () => (
    <View style={styles.pageContainer}>
      <View style={styles.sectionRow}>
        <View>
          <Text style={styles.pageTitle}>Stok Barang</Text>
          <Text style={styles.pageSubtitle}>{inventory.length} spare part</Text>
        </View>
        <TouchableOpacity style={styles.btnAdd} onPress={openAddStokModal}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.btnAddText}>Tambah</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={{ marginTop: 20 }}>
        {inventory.map(item => (
          <View key={item.id} style={styles.stokCard}>
             <View style={[styles.stokIcon, { backgroundColor: item.alert ? '#FFF9E6' : '#E6F2FF' }]}>
               <MaterialCommunityIcons name={item.alert ? "alert-outline" : "cube-outline"} size={24} color={item.alert ? "#FFC107" : "#007AFF"} />
             </View>
             <View style={{ flex: 1 }}>
               <Text style={styles.stokName}>{item.name}</Text>
               <Text style={styles.stokDetail}>Stok: {item.stock} · Rp {parseInt(item.price).toLocaleString('id-ID')}</Text>
             </View>
             <View style={{ flexDirection: 'row', alignItems: 'center' }}>
               <TouchableOpacity onPress={() => openEditStokModal(item)} style={{ padding: 8, marginRight: 5 }}>
                 <Ionicons name="pencil-outline" size={22} color="#0084FF" />
               </TouchableOpacity>
               <TouchableOpacity onPress={() => handleDeleteStok(item.id, item.name)} style={{ padding: 8 }}>
                 <Ionicons name="trash-outline" size={22} color="#F44336" />
               </TouchableOpacity>
             </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );

  const renderLayanan = () => (
    <View style={styles.pageContainer}>
      <View style={styles.sectionRow}>
        <View>
          <Text style={styles.pageTitle}>Layanan Servis</Text>
          <Text style={styles.pageSubtitle}>{services.length} jenis layanan</Text>
        </View>
        <TouchableOpacity style={styles.btnAdd} onPress={openAddServiceModal}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.btnAddText}>Tambah</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={{ marginTop: 20 }}>
        {services.map(item => (
          <View key={item.id} style={styles.stokCard}>
             <View style={[styles.stokIcon, { backgroundColor: '#E8F5E9' }]}>
               <Ionicons name="build-outline" size={24} color="#4CAF50" />
             </View>
             <View style={{ flex: 1 }}>
               <Text style={styles.stokName}>{item.name}</Text>
               <Text style={styles.stokDetail}>{item.time} · Rp {parseInt(item.price).toLocaleString('id-ID')}</Text>
               <Text style={styles.catBadge}>Kategori: {item.category || 'Motor'}</Text>
             </View>
             <View style={{ flexDirection: 'row', alignItems: 'center' }}>
               <TouchableOpacity onPress={() => openEditServiceModal(item)} style={{ padding: 8, marginRight: 5 }}>
                 <Ionicons name="pencil-outline" size={22} color="#0084FF" />
               </TouchableOpacity>
               <TouchableOpacity onPress={() => handleDeleteService(item.id, item.name)} style={{ padding: 8 }}>
                 <Ionicons name="trash-outline" size={22} color="#F44336" />
               </TouchableOpacity>
             </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={activeTab === 'Dashboard' ? "light-content" : "dark-content"} />
      
      {activeTab === 'Dashboard' && renderDashboard()}
      {activeTab === 'Antrean' && renderAntrean()}
      {activeTab === 'Stok' && renderStok()}
      {activeTab === 'Layanan' && renderLayanan()}
      {activeTab === 'Chat' && renderChatList()}
      {activeTab === 'Laporan' && renderLaporan()}

      {/* MODAL PROFIL BENGKEL */}
      <Modal visible={profileModal} animationType="slide" transparent={true}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Profil Bengkel</Text>
            <Text style={styles.labelModalSmall}>Nama Bengkel</Text>
            <TextInput style={styles.modalInput} value={bengkelName} onChangeText={setBengkelName} />
            <Text style={styles.labelModalSmall}>Alamat Lengkap</Text>
            <TextInput style={[styles.modalInput, { height: 60 }]} multiline value={bengkelAddress} onChangeText={setBengkelAddress} />
            <Text style={styles.labelModalSmall}>Deskripsi (Spesialisasi)</Text>
            <TextInput style={[styles.modalInput, { height: 60 }]} multiline value={bengkelDesc} onChangeText={setBengkelDesc} />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setProfileModal(false)}><Text style={{ color: '#999' }}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSaveProfile} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: 'bold' }}>Simpan Profil</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL ULASAN DARI TABEL BOOKINGS */}
      <Modal visible={reviewsModal} animationType="slide" transparent={true}>
        <View style={styles.overlay}>
          <View style={[styles.modalBox, { maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Ulasan Pelanggan</Text>
            {ratedBookings.length === 0 ? (
              <Text style={{ textAlign: 'center', color: '#888', marginVertical: 30 }}>Belum ada ulasan yang masuk.</Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {ratedBookings.map(r => (
                  <View key={r.id} style={{ borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingVertical: 12 }}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontWeight: 'bold', fontSize: 15, color: '#333' }}>
                        {realCustomerNames[r.id] || r.customerName || "Pelanggan"}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="star" size={14} color="#FFD700" />
                        <Text style={{ fontWeight: 'bold', marginLeft: 4 }}>{r.rating || 5}</Text>
                      </View>
                    </View>
                    <Text style={{ color: '#666', marginTop: 5, fontSize: 13, fontStyle: 'italic' }}>
                      "{r.review || 'Tidak ada komentar'}"
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
            <TouchableOpacity style={[styles.btnSave, { marginTop: 20, backgroundColor: '#000051', width: '100%' }]} onPress={() => setReviewsModal(false)}>
              <Text style={{ color: '#fff', fontWeight: 'bold', textAlign: 'center' }}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL TAMBAH/EDIT STOK */}
      <Modal visible={modalVisible} animationType="fade" transparent={true}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{editStokId ? "Edit Nama Barang" : "Tambah Stok"}</Text>
            
            <Text style={styles.labelModalSmall}>Nama Barang</Text>
            <TextInput style={styles.modalInput} placeholder="Nama Barang" value={itemName} onChangeText={setItemName} />
            
            <View style={styles.rowBetween}>
              <View style={{ width: '45%' }}>
                <Text style={styles.labelModalSmall}>Stok Awal</Text>
                <TextInput 
                  style={[styles.modalInput, editStokId ? { backgroundColor: '#E0E0E0', color: '#999' } : {}]} 
                  placeholder="Stok" 
                  keyboardType="numeric" 
                  value={itemStock} 
                  onChangeText={setItemStock} 
                  editable={!editStokId} // <-- Kunci biar nggak bisa diketik kalau lagi edit
                />
              </View>
              <View style={{ width: '50%' }}>
                <Text style={styles.labelModalSmall}>Harga</Text>
                <TextInput 
                  style={[styles.modalInput, editStokId ? { backgroundColor: '#E0E0E0', color: '#999' } : {}]} 
                  placeholder="Harga" 
                  keyboardType="numeric" 
                  value={itemPrice} 
                  onChangeText={setItemPrice} 
                  editable={!editStokId} // <-- Kunci biar nggak bisa diketik kalau lagi edit
                />
              </View>
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setModalVisible(false); setEditStokId(null); setItemName(''); setItemStock(''); setItemPrice(''); }}>
                <Text style={{ color: '#999' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSaveStok}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL TAMBAH/EDIT LAYANAN */}
      <Modal visible={serviceModalVisible} animationType="fade" transparent={true}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{editServiceId ? "Edit Layanan Servis" : "Tambah Layanan"}</Text>
            <TextInput style={styles.modalInput} placeholder="Nama Servis" value={srvName} onChangeText={setSrvName} />
            <View style={styles.rowBetween}>
              <View style={{ width: '45%' }}><TextInput style={styles.modalInput} placeholder="30 min" value={srvTime} onChangeText={setSrvTime} /></View>
              <View style={{ width: '50%' }}><TextInput style={styles.modalInput} placeholder="Harga" keyboardType="numeric" value={srvPrice} onChangeText={setSrvPrice} /></View>
            </View>
            <Text style={styles.labelModalSmall}>Kategori:</Text>
            <View style={[styles.rowBetween, { marginBottom: 15 }]}>
              <TouchableOpacity onPress={() => setSrvCategory('Motor')} style={[styles.catBtn, srvCategory === 'Motor' && styles.catBtnActive]}>
                <Text style={[styles.catText, srvCategory === 'Motor' && styles.catTextActive]}>MOTOR</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSrvCategory('Mobil')} style={[styles.catBtn, srvCategory === 'Mobil' && styles.catBtnActive]}>
                <Text style={[styles.catText, srvCategory === 'Mobil' && styles.catTextActive]}>MOBIL</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setServiceModalVisible(false); setEditServiceId(null); setSrvName(''); setSrvTime(''); setSrvPrice(''); }}><Text style={{ color: '#999' }}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSaveService}><Text style={{ color: '#fff', fontWeight: 'bold' }}>Simpan</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL TARIK SALDO */}
      <Modal visible={withdrawModal} animationType="slide" transparent={true}>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Penarikan Saldo</Text>
            <View style={[styles.rowBetween, { marginBottom: 20 }]}>
              <TouchableOpacity onPress={() => { setWdMethod('Bank'); setWdTargetName(''); }} style={[styles.catBtn, wdMethod === 'Bank' && styles.catBtnActive]}>
                <Text style={[styles.catText, wdMethod === 'Bank' && styles.catTextActive]}>Transfer Bank</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setWdMethod('E-Wallet'); setWdTargetName(''); }} style={[styles.catBtn, wdMethod === 'E-Wallet' && styles.catBtnActive]}>
                <Text style={[styles.catText, wdMethod === 'E-Wallet' && styles.catTextActive]}>E-Wallet</Text>
              </TouchableOpacity>
            </View>
            <TextInput style={styles.modalInput} placeholder={wdMethod === 'Bank' ? "Nama Bank (BCA/BNI)" : "Jenis E-Wallet (DANA/OVO)"} value={wdTargetName} onChangeText={setWdTargetName} />
            <TextInput style={styles.modalInput} placeholder={wdMethod === 'Bank' ? "Nomor Rekening" : "Nomor HP Akun"} keyboardType="numeric" value={wdAccountNum} onChangeText={setWdAccountNum} />
            <TextInput style={styles.modalInput} placeholder="Nominal (Min Rp 10.000)" keyboardType="numeric" value={withdrawAmount} onChangeText={setWithdrawAmount} />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setWithdrawModal(false)}><Text style={{ color: '#999' }}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.btnSave, { backgroundColor: '#000051' }]} onPress={handleWithdraw} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: 'bold' }}>Tarik Sekarang</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.bottomTabBar}>
        <TabButton label="Home" icon="view-dashboard" active={activeTab === 'Dashboard'} onPress={() => setActiveTab('Dashboard')} isMCI />
        <TabButton label="Antrean" icon="list" active={activeTab === 'Antrean'} onPress={() => setActiveTab('Antrean')} />
        <TabButton label="Stok" icon="cube" active={activeTab === 'Stok'} onPress={() => setActiveTab('Stok')} isMCI />
        <TabButton label="Layanan" icon="build" active={activeTab === 'Layanan'} onPress={() => setActiveTab('Layanan')} isMCI={false} />
        <TabButton label="Chat" icon="chatbubbles" active={activeTab === 'Chat'} onPress={() => setActiveTab('Chat')} isMCI={false} />
        <TabButton label="Laporan" icon="poll" active={activeTab === 'Laporan'} onPress={() => setActiveTab('Laporan')} isMCI />
      </View>
    </SafeAreaView>
  );
}

const TabButton = ({ label, icon, active, onPress, isMCI }: any) => (
  <TouchableOpacity style={{ alignItems: 'center' }} onPress={onPress}>
    {isMCI ? (
      <MaterialCommunityIcons name={icon} size={24} color={active ? "#000051" : "#CCC"} />
    ) : (
      <Ionicons name={icon} size={24} color={active ? "#000051" : "#CCC"} />
    )}
    <Text style={{ fontSize: 9, color: active ? "#000051" : "#CCC", marginTop: 4 }}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerBlue: { backgroundColor: '#000051', height: 210, borderBottomLeftRadius: 45, borderBottomRightRadius: 45, paddingHorizontal: 25, paddingTop: 20 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  headerLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  bengkelTitleText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  notifBtn: { backgroundColor: 'rgba(255,255,255,0.1)', padding: 10, borderRadius: 15 },
  statsFloating: { flexDirection: 'row', justifyContent: 'space-between', position: 'absolute', bottom: -35, left: 25, right: 25 },
  statBox: { backgroundColor: '#fff', width: '31%', height: 90, borderRadius: 16, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  statValBox: { color: '#000', fontSize: 18, fontWeight: 'bold', marginVertical: 4 },
  statLabelBox: { color: '#888', fontSize: 11, fontWeight: 'bold', textAlign: 'center' },
  operasionalBox: { backgroundColor: '#fff', marginHorizontal: 25, marginTop: 55, padding: 18, borderRadius: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 4 },
  opTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  toggleBg: { width: 60, height: 32, borderRadius: 20, justifyContent: 'center', paddingHorizontal: 4 },
  toggleCircle: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
  mainContent: { flex: 1, marginTop: 15, paddingHorizontal: 25 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold' },
  orderCard: { backgroundColor: '#fff', borderRadius: 20, padding: 18, marginBottom: 15, borderWidth: 1, borderColor: '#F5F5F5', elevation: 2 },
  custName: { fontSize: 16, fontWeight: 'bold' },
  vehText: { color: '#777', fontSize: 13, marginTop: 4 },
  pageContainer: { flex: 1, backgroundColor: '#F5F6F8', paddingHorizontal: 25, paddingTop: 50 },
  pageTitle: { fontSize: 24, fontWeight: 'bold' },
  pageSubtitle: { fontSize: 14, color: '#999', marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  btnAdd: { backgroundColor: '#007AFF', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  btnAddText: { color: '#fff', fontWeight: 'bold', marginLeft: 5 },
  stokCard: { backgroundColor: '#fff', borderRadius: 18, padding: 15, marginBottom: 12, flexDirection: 'row', alignItems: 'center', elevation: 2 },
  stokIcon: { width: 45, height: 45, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  stokName: { fontSize: 16, fontWeight: 'bold' },
  stokDetail: { fontSize: 13, color: '#BBB', marginTop: 3 },
  summaryCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginTop: 20, elevation: 4 },
  summaryLabel: { color: '#AAA', fontSize: 13 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  summaryValue: { fontSize: 28, fontWeight: 'bold' },
  sectionTitleSmall: { fontSize: 17, fontWeight: 'bold', marginTop: 25, marginBottom: 15 },
  transCard: { backgroundColor: '#fff', borderRadius: 15, padding: 15, marginBottom: 10, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#F0F0F0' },
  transName: { fontSize: 15, fontWeight: 'bold' },
  transDesc: { fontSize: 12, color: '#BBB', marginTop: 2 },
  transAmt: { fontSize: 14, fontWeight: 'bold' },
  bottomTabBar: { flexDirection: 'row', backgroundColor: '#fff', height: 80, borderTopWidth: 1, borderColor: '#F0F0F0', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingBottom: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 25 },
  modalBox: { backgroundColor: '#fff', borderRadius: 25, padding: 25 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  modalInput: { backgroundColor: '#F5F6F8', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#DDD', marginBottom: 15 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  btnSave: { backgroundColor: '#007AFF', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 12 },
  btnActionSmall: { backgroundColor: '#007AFF', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  btnFoto: { backgroundColor: '#0084FF', padding: 12, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  previewImage: { width: '100%', height: 150, borderRadius: 15, marginBottom: 10 },
  catBadge: { fontSize: 11, color: '#007AFF', fontWeight: 'bold', marginTop: 4 },
  labelModalSmall: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, color: '#333' },
  catBtn: { flex: 1, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#DDD', alignItems: 'center', marginHorizontal: 4 },
  catBtnActive: { backgroundColor: '#000051', borderColor: '#000051' },
  catText: { fontWeight: 'bold', color: '#888', fontSize: 12 },
  catTextActive: { color: '#fff' },
  doneBadge: { backgroundColor: '#E8F5E9', padding: 10, borderRadius: 10 },
  doneText: { color: '#4CAF50', fontWeight: 'bold', textAlign: 'center' },
  btnWithdraw: { backgroundColor: '#000051', padding: 14, borderRadius: 12, marginTop: 20 },
  filterTab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  filterTabActive: { borderBottomColor: '#000051' },
  filterTabText: { color: '#888', fontWeight: 'bold' },
  filterTextActive: { color: '#000051' },
  chatListCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 15, backgroundColor: '#fff', borderRadius: 15, marginBottom: 12, elevation: 2 },
  avatarBox: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#E6F2FF', justifyContent: 'center', alignItems: 'center', marginRight: 15, position: 'relative' },
  avatarText: { fontSize: 20, fontWeight: 'bold', color: '#0084FF' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#4CAF50', borderWidth: 2, borderColor: '#FFF' },
  chatListInfo: { flex: 1 },
  chatListName: { fontSize: 16, fontWeight: 'bold', color: '#333', flex: 1 },
  chatListTime: { fontSize: 11, color: '#AAA' },
  chatListService: { fontSize: 13, color: '#555', marginTop: 2 },
  chatListMsg: { fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 4 }
});