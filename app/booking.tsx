import { FontAwesome, Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { addDoc, collection, getDocs, onSnapshot, query, serverTimestamp, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../firebaseconfig';

const { width } = Dimensions.get('window');

const TIME_SLOTS = ["08.00", "09.00", "10.00", "11.00", "13.00", "14.00", "15.00", "16.00"];

const PAYMENT_METHODS = [
  { id: 'p1', title: 'E-Wallet', sub: 'GoPay,OVO,DANA', icon: 'wallet-outline' },
  { id: 'p2', title: 'QRIS', sub: 'Scan QR untuk bayar', icon: 'qr-code-outline' },
  { id: 'p3', title: 'Virtual Account', sub: 'Transfer bank', icon: 'receipt-outline' }
];

export default function BookingScreen() {
  const router = useRouter();
  const user = auth.currentUser;

  // --- STATES ---
  const [step, setStep] = useState(1);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bengkels, setBengkels] = useState<any[]>([]); 
  const [daftarServis, setDaftarServis] = useState<any[]>([]); 
  
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [selectedVehicleType, setSelectedVehicleType] = useState<string>('Motor'); 
  const [selectedBengkelId, setSelectedBengkelId] = useState<string | null>(null);
  
  const [selectedServisIds, setSelectedServisIds] = useState<string[]>([]);
  
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [showVaModal, setShowVaModal] = useState(false);
  
  const servisTerpilih = daftarServis.filter(s => selectedServisIds.includes(s.id));

  const BIAYA_APLIKASI = 2000; 
  const hargaServis = servisTerpilih.reduce((sum, s) => sum + Number(s.price || 0), 0);
  const totalBayar = hargaServis + BIAYA_APLIKASI;
  
  const [currentCoords, setCurrentCoords] = useState<{ lat: number, lng: number } | null>({ lat: -7.327433, lng: 108.223212 });
  const [userAddress, setUserAddress] = useState("Mencari lokasi...");
  
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. GENERATE TANGGAL
  const getDates = () => {
    const dates = [];
    for (let i = 0; i < 8; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push({
        full: d.toISOString().split('T')[0],
        day: d.toLocaleDateString('id-ID', { weekday: 'short' }),
        num: d.getDate(),
        month: d.toLocaleDateString('id-ID', { month: 'short' })
      });
    }
    return dates;
  };

  // 2. SYNC KENDARAAN USER
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "vehicles"), where("userId", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setVehicles(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  // 3. SYNC BENGKEL
  useEffect(() => {
    const qBengkel = query(
      collection(db, "users"), 
      where("role", "==", "bengkel"),
      where("isOpen", "==", true) 
    );
    
    const unsubBengkel = onSnapshot(qBengkel, (snap) => {
      setBengkels(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubBengkel();
  }, []);

  // 4. TRACKING LOKASI USER
  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') throw new Error("Izin ditolak"); 

        let location = await Location.getLastKnownPositionAsync({});
        if (!location) {
          location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
        }
        
        if (location) {
          setCurrentCoords({ lat: location.coords.latitude, lng: location.coords.longitude });
          let geocode = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          });
          if (geocode.length > 0) {
            let address = geocode[0].street || geocode[0].name || "Lokasi Anda";
            setUserAddress(address);
          }
        } else {
          throw new Error("Lokasi kosong"); 
        }
      } catch (error) {
        console.log("GPS Asli Gagal, mengaktifkan Auto-Fallback:", error);
        setCurrentCoords({ lat: -7.327433, lng: 108.223212 });
        setUserAddress("Jl. Siliwangi (Otomatis karena GPS lambat)");
      }
    })();
  }, []);

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const p = 0.017453292519943295;
    const c = Math.cos;
    const a = 0.5 - c((lat2 - lat1) * p) / 2 + c(lat1 * p) * c(lat2 * p) * (1 - c((lon2 - lon1) * p)) / 2;
    return 12742 * Math.asin(Math.sqrt(a)); 
  };

  const sortedBengkel = [...bengkels].map(b => {
    let dist = 0;
    const bLat = Number(b.location?.lat || 0); 
    const bLng = Number(b.location?.lng || 0);

    if (currentCoords && bLat !== 0 && bLng !== 0) {
      dist = calculateDistance(currentCoords.lat, currentCoords.lng, bLat, bLng);
    }
    
    return { ...b, distance: dist, hasLocation: bLat !== 0 };
  }).sort((a, b) => {
    if (!a.hasLocation) return 1;
    if (!b.hasLocation) return -1;
    return a.distance - b.distance;
  });

  const toggleServis = (id: string) => {
    setSelectedServisIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id); 
      } else {
        return [...prev, id]; 
      }
    });
  };

  // --- FUNGSI EKSEKUSI BOOKING KE FIREBASE ---
  const processBookingData = async () => {
    setIsSubmitting(true);
    try {
      const vehicle = vehicles.find(v => v.id === selectedVehicleId);
      const bengkel = bengkels.find(b => b.id === selectedBengkelId);

      if (servisTerpilih.length === 0) {
        Alert.alert("Error", "Data servis tidak ditemukan.");
        setIsSubmitting(false);
        return;
      }

      // Cek Stok Pintar
      const qStock = query(
        collection(db, "inventory"),
        where("bengkelId", "==", bengkel?.id)
      );
      const snapStock = await getDocs(qStock);
      
      if (!snapStock.empty) {
        for (const srv of servisTerpilih) {
          const namaServis = (srv.name || "").toLowerCase();
          let intiServis = namaServis.replace(/ganti|service|servis|pasang|cek|perbaikan/g, "").trim();

          const itemYangCocok = snapStock.docs.find(doc => {
            const namaBarang = (doc.data().name || "").toLowerCase().trim();
            if (namaBarang === "") return false;
            
            if (namaServis.includes(namaBarang)) return true;
            if (intiServis !== "" && namaBarang.includes(intiServis)) return true;

            const kataKataServis = intiServis.split(" ").filter((k: string) => k.length >= 3);
            return kataKataServis.some((kata: string) => namaBarang.includes(kata));
          });

          if (itemYangCocok) {
            const dataBarang = itemYangCocok.data();
            if (dataBarang.stock <= 0) {
              Alert.alert("Stok Habis ⚠️", `Maaf, persediaan sparepart untuk "${srv.name}" di bengkel ini sedang kosong.`);
              setIsSubmitting(false);
              return; 
            }
          }
        }
      }

      const combinedServiceNames = servisTerpilih.map(s => s.name).join(', ');

      await addDoc(collection(db, "bookings"), {
        userId: user?.uid,
        customerName: user?.displayName || "Pelanggan", 
        vehicleName: vehicle?.vehicleName || "Kendaraan",
        plateNumber: vehicle?.plateNumber || "-",
        bengkelId: bengkel?.id,
        bengkelName: bengkel?.name || "Bengkel",
        serviceName: combinedServiceNames, 
        totalPrice: hargaServis, 
        bookingDate: selectedDate,
        bookingTime: selectedTime,
        status: "Menunggu",
        createdAt: serverTimestamp(),
      });

      setStep(6); 
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal melakukan pembayaran.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (step === 1 && selectedVehicleId) {
      setStep(2);
    } 
    else if (step === 2 && selectedBengkelId) {
      setIsSubmitting(true);
      try {
        const qServis = query(collection(db, "services"), where("bengkelId", "==", selectedBengkelId));
        const snapServis = await getDocs(qServis);
        
        setDaftarServis(snapServis.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setStep(3);
      } catch (e) {
        console.error(e);
        Alert.alert("Error", "Gagal memuat layanan bengkel.");
      } finally {
        setIsSubmitting(false);
      }
    } 
    else if (step === 3 && selectedServisIds.length > 0) {
      setStep(4);
    } 
    else if (step === 4 && selectedTime) {
      setStep(5);
    } 
    else if (step === 5 && selectedPaymentId) {
      if (selectedPaymentId === 'p2') {
        setShowQrisModal(true); 
      } else if (selectedPaymentId === 'p3') {
        setShowVaModal(true);   
      } else {
        processBookingData();   
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={step === 6 ? "dark-content" : "light-content"} />
      
      {step < 6 ? (
        <>
          <View style={[styles.header, step === 5 && { paddingBottom: 25 }]}>
            <View style={styles.headerTop}>
              <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : router.back()}>
                <Ionicons name="arrow-back" size={28} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>{step === 5 ? "Pembayaran" : "Booking Servis"}</Text>
            </View>
            
            {step < 5 && (
              <View style={styles.progressContainer}>
                {['Kendaraan', 'Bengkel', 'Servis', 'Jadwal'].map((label, index) => (
                  <View key={index} style={styles.progressStep}>
                    <View style={[styles.progressBar, step >= index + 1 && styles.activeBar]} />
                    <Text style={[styles.progressText, step >= index + 1 && styles.activeText]}>{label}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            
            {/* STEP 1: KENDARAAN */}
            {step === 1 && (
              <>
                <Text style={styles.sectionTitle}>Pilih Kendaraan Anda</Text>
                {loading ? <ActivityIndicator color="#000051" /> : vehicles.length === 0 ? (
                  <Text style={{textAlign: 'center', marginTop: 20, color: '#888'}}>Belum ada kendaraan. Silakan tambah di profil.</Text>
                ) : vehicles.map((v) => {
                  const isSelected = selectedVehicleId === v.id;
                  return (
                    <TouchableOpacity 
                      key={v.id} 
                      onPress={() => {
                        setSelectedVehicleId(v.id);
                        setSelectedVehicleType(v.vehicleType || 'Motor'); 
                        setSelectedServisIds([]); 
                      }} 
                      style={[styles.card, isSelected && styles.selectedBorderBlue]}
                    >
                      <View style={[styles.iconCircle, { backgroundColor: v.vehicleType === 'Mobil' ? '#00008B' : '#007AFF' }]}>
                        <Ionicons name={v.vehicleType === 'Mobil' ? "car" : "bicycle"} size={24} color="#FFF" />
                      </View>
                      <View style={styles.cardMain}>
                        <Text style={styles.cardTitle}>{v.vehicleName}</Text>
                        <Text style={styles.cardSub}>{v.plateNumber}</Text>
                      </View>
                      <View style={styles.boxRight}>
                        <Text style={styles.labelSmall}>Servis</Text>
                        <Text style={styles.valSmall}>{v.lastService || '-'}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {/* STEP 2: BENGKEL */}
            {step === 2 && (
              <>
                <View style={styles.locationContainer}>
                  <View style={styles.locationIconBox}>
                    <Ionicons name="location" size={22} color="#FF3B30" />
                  </View>
                  <View style={styles.locationTextContainer}>
                    <Text style={styles.locationLabel}>Lokasi Anda</Text>
                    <Text style={styles.locationValue} numberOfLines={1}>{userAddress}</Text>
                  </View>
                  <TouchableOpacity style={styles.locationBtnEdit} onPress={() => Alert.alert('Fitur Peta', 'Nantinya fitur ini akan membuka Map agar pelanggan bebas menggeser Pin lokasi.')}>
                    <Text style={styles.locationBtnText}>Ubah</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.sectionTitle}>Pilih Bengkel Terdekat</Text>
                {bengkels.length === 0 ? (
                  <Text style={{textAlign: 'center', marginTop: 20, color: '#888'}}>Tidak ada bengkel terdekat ditemukan.</Text>
                ) : sortedBengkel.map((b) => {
                  const isSelected = selectedBengkelId === b.id;
                  const namaBengkel = b.name || b.namaBengkel || "Bengkel Tanpa Nama";
                  const alamatBengkel = b.address || b.alamat || "Alamat tidak tersedia";
                  
                  let distanceText = "Lokasi belum aktif";
                  if (b.hasLocation) {
                    if (b.distance < 1) {
                      distanceText = `${Math.round(b.distance * 1000)} m`;
                    } else {
                      distanceText = `${b.distance.toFixed(1)} km`;
                    }
                  }
                  
                  // LOGIKA SINKRONISASI RATING DI SINI
                  const ratingAkurat = b.rating ? Number(b.rating).toFixed(1) : "Baru";
                  const jumlahUlasan = b.totalReviews ? `(${b.totalReviews})` : "";
                  
                  return (
                    <TouchableOpacity key={b.id} onPress={() => setSelectedBengkelId(b.id)} style={[styles.card, isSelected && styles.selectedBorderBlue]}>
                      <View style={styles.cardMain}>
                        <Text style={styles.cardTitle}>{namaBengkel}</Text>
                        <Text style={styles.cardSub} numberOfLines={1}>{alamatBengkel}</Text>
                        
                        <View style={styles.gpsRow}>
                          <Ionicons name="navigate" size={14} color="#0084FF" />
                          <Text style={styles.gpsText}>{distanceText}</Text>
                        </View>
                      </View>
                        
                      <View style={styles.boxRight}>
                        <FontAwesome name="star" size={16} color="#FFD700" />
                        <Text style={styles.valSmall}>{ratingAkurat}</Text>
                        {jumlahUlasan !== "" && (
                          <Text style={{ fontSize: 9, color: '#AAA', marginTop: 2 }}>{jumlahUlasan}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {/* STEP 3: SERVIS */}
            {step === 3 && (
              <>
                <Text style={styles.sectionTitle}>Pilih Jenis Servis ({selectedVehicleType})</Text>
                <Text style={{color: '#888', marginBottom: 15, fontSize: 13}}>Anda bisa memilih lebih dari satu layanan.</Text>
                
                {(() => {
                  const filteredServis = daftarServis.filter(s => 
                    (s.category || 'Motor').toLowerCase() === selectedVehicleType.toLowerCase()
                  );

                  if (filteredServis.length === 0) {
                    return <Text style={{textAlign: 'center', marginTop: 20, color: '#888'}}>Bengkel ini tidak melayani kendaraan {selectedVehicleType} Anda.</Text>;
                  }

                  return filteredServis.map((s) => {
                    const isSelected = selectedServisIds.includes(s.id);
                    return (
                      <TouchableOpacity 
                        key={s.id} 
                        onPress={() => toggleServis(s.id)} 
                        style={[styles.servisCard, isSelected && styles.selectedBorderBlue]}
                      >
                        <View style={[styles.radioCircle, isSelected && styles.radioActive, isSelected && { backgroundColor: '#0084FF' }]}>
                          {isSelected && <Ionicons name="checkmark" size={16} color="#fff" />}
                        </View>
                        <View style={styles.servisInfo}>
                          <Text style={styles.servisName}>{s.name}</Text>
                          <View style={styles.timeRow}>
                            <Ionicons name="time-outline" size={14} color="#AAA" />
                            <Text style={styles.timeText}>{s.time || 'Estimasi bengkel'}</Text>
                          </View>
                        </View>
                        <Text style={styles.servisPrice}>Rp {Number(s.price).toLocaleString('id-ID')}</Text>
                      </TouchableOpacity>
                    );
                  });
                })()}
              </>
            )}

            {/* STEP 4: JADWAL */}
            {step === 4 && (
              <>
                <Text style={styles.sectionTitle}>Pilih Tanggal</Text>
                <View style={styles.gridContainer}>
                  {getDates().map((d) => {
                    const isSelected = selectedDate === d.full;
                    return (
                      <TouchableOpacity key={d.full} onPress={() => setSelectedDate(d.full)} style={[styles.dateGridItem, isSelected && styles.selectedBorderBlue]}>
                        <Text style={styles.dayText}>{d.day}</Text>
                        <Text style={styles.numText}>{d.num} {d.month}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Pilih Jam</Text>
                <View style={styles.gridContainer}>
                  {TIME_SLOTS.map((t) => {
                    const isSelected = selectedTime === t;
                    const now = new Date();
                    const todayStr = now.toISOString().split('T')[0]; 
                    const currentHour = now.getHours(); 
                    const slotHour = parseInt(t.split('.')[0], 10); 
                    
                    const isPast = selectedDate === todayStr && slotHour <= currentHour;

                    return (
                      <TouchableOpacity 
                        key={t} 
                        onPress={() => setSelectedTime(t)} 
                        disabled={isPast} 
                        style={[
                          styles.timeGridItem, 
                          isSelected && styles.selectedBorderBlue,
                          isPast && { backgroundColor: '#F0F0F0', elevation: 0 } 
                        ]}
                      >
                        <Text style={[
                          styles.timeTextGrid, 
                          isPast && { color: '#CCC', textDecorationLine: 'line-through' } 
                        ]}>
                          {t}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {/* STEP 5: PEMBAYARAN */}
            {step === 5 && (
              <>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryTitle}>Estimasi Biaya</Text>
                  
                  {servisTerpilih.map(s => (
                    <View key={s.id} style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>{s.name}</Text>
                      <Text style={styles.summaryValue}>Rp {Number(s.price).toLocaleString('id-ID')}</Text>
                    </View>
                  ))}

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Biaya Aplikasi</Text>
                    <Text style={styles.summaryValue}>
                      Rp {BIAYA_APLIKASI.toLocaleString('id-ID')}
                    </Text>
                  </View>
                  
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>
                      Rp {totalBayar.toLocaleString('id-ID')}
                    </Text>
                  </View>
                </View>
                
                <Text style={[styles.sectionTitle, { fontSize: 16, marginTop: 10 }]}>Metode Pembayaran</Text>
                {PAYMENT_METHODS.map((p) => {
                  const isSelected = selectedPaymentId === p.id;
                  return (
                    <TouchableOpacity key={p.id} onPress={() => setSelectedPaymentId(p.id)} style={[styles.payCard, isSelected && styles.selectedBorderBlue]}>
                      <View style={styles.payIconBox}>
                        <Ionicons name={p.icon as any} size={24} color="#0084FF" />
                      </View>
                      <View style={styles.payInfo}>
                        <Text style={styles.payTitle}>{p.title}</Text>
                        <Text style={styles.paySub}>{p.sub}</Text>
                      </View>
                      <Text style={styles.payArrow}>&gt;</Text>
                    </TouchableOpacity>
                  );
                })}

                <View style={styles.secureRow}>
                  <Ionicons name="shield-checkmark-outline" size={14} color="#4CAF50" />
                  <Text style={styles.secureText}>Pembayaran Anda dilindungi enkripsi end-to-end</Text>
                </View>
              </>
            )}
          </ScrollView>

          {/* FOOTER */}
          <View style={styles.footer}>
            <TouchableOpacity 
              style={[styles.btnBlue, isSubmitting && { opacity: 0.7 }]} 
              onPress={handleNext} 
              disabled={
                isSubmitting || 
                (step === 1 && !selectedVehicleId) || 
                (step === 2 && !selectedBengkelId) || 
                (step === 3 && selectedServisIds.length === 0) || 
                (step === 4 && !selectedTime) || 
                (step === 5 && !selectedPaymentId)
              }
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnBlueText}>
                  {step === 4 ? "Lihat Estimasi Biaya >" : step === 5 ? `Lanjut Pembayaran` : "Lanjut >"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : (
        /* STEP 6: HALAMAN SUKSES */
        <View style={styles.successContainer}>
          <View style={styles.successIconCircle}>
            <Ionicons name="checkmark" size={60} color="#FFF" />
          </View>
          <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
          <Text style={styles.successSub}>Transaksi senilai</Text>
          
          <Text style={styles.successPrice}>
            Rp {totalBayar.toLocaleString('id-ID')}
          </Text>

          <View style={styles.successSecureRow}>
            <Ionicons name="shield-checkmark-outline" size={16} color="#4CAF50" />
            <Text style={styles.successSecureText}>Transaksi terenkripsi & aman</Text>
          </View>

          <TouchableOpacity style={styles.btnDashboard} onPress={() => router.replace('/(tabs)')}>
            <Text style={styles.btnDashboardText}>Kembali ke Dashboard</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* --- MODAL POP-UP QRIS KHUSUS --- */}
      <Modal visible={showQrisModal} animationType="slide" transparent={true}>
        <View style={styles.overlayQris}>
          <View style={styles.modalQrisBox}>
            <View style={styles.qrisHeader}>
              <Text style={styles.qrisTitle}>QRIS Pembayaran</Text>
              <TouchableOpacity onPress={() => setShowQrisModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.qrisSubTitle}>Total Tagihan</Text>
            <Text style={styles.qrisPriceTag}>Rp {totalBayar.toLocaleString('id-ID')}</Text>
            
            <View style={styles.qrisImageContainer}>
              <Image 
                source={{ uri: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=DummyQRIS_Pembayaran_Autocare' }} 
                style={styles.qrisImage} 
                resizeMode="contain"
              />
            </View>

            <Text style={styles.qrisInstruction}>
              Buka aplikasi M-Banking atau E-Wallet Anda (GoPay, OVO, DANA), lalu scan QR code di atas.
            </Text>

            <TouchableOpacity 
              style={[styles.btnBlue, { width: '100%', marginTop: 20 }]} 
              onPress={() => {
                setShowQrisModal(false);
                processBookingData(); 
              }}
            >
              <Text style={styles.btnBlueText}>Saya Sudah Bayar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- MODAL POP-UP VIRTUAL ACCOUNT --- */}
      <Modal visible={showVaModal} animationType="slide" transparent={true}>
        <View style={styles.overlayQris}>
          <View style={styles.modalQrisBox}>
            <View style={styles.qrisHeader}>
              <Text style={styles.qrisTitle}>Virtual Account</Text>
              <TouchableOpacity onPress={() => setShowVaModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.qrisSubTitle}>Total Tagihan</Text>
            <Text style={styles.qrisPriceTag}>Rp {totalBayar.toLocaleString('id-ID')}</Text>
            
            <View style={styles.vaContainer}>
              <Text style={styles.vaBankLabel}>Bank BCA</Text>
              <Text style={styles.vaNumber}>
                8077 {user?.uid ? user.uid.substring(0, 6).toUpperCase() : '123456'}
              </Text>
              <Text style={styles.qrisInstruction}>
                Salin nomor seri VA di atas dan gunakan menu Transfer {'>'} Virtual Account pada M-Banking Anda.
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.btnBlue, { width: '100%', marginTop: 20 }]} 
              onPress={() => {
                setShowVaModal(false);
                processBookingData(); 
              }}
            >
              <Text style={styles.btnBlueText}>Saya Sudah Transfer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' }, 
  header: { backgroundColor: '#00004D', paddingTop: 60, paddingBottom: 30, paddingHorizontal: 25, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginLeft: 15 },
  progressContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  progressStep: { alignItems: 'center', flex: 1 },
  progressBar: { width: '90%', height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, marginBottom: 8 },
  activeBar: { backgroundColor: '#2196F3' },
  progressText: { color: '#fff', fontSize: 10, opacity: 0.5 },
  activeText: { opacity: 1, fontWeight: 'bold' },
  content: { padding: 25 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#000', marginBottom: 20 },
  
  card: { backgroundColor: '#fff', padding: 18, borderRadius: 22, flexDirection: 'row', alignItems: 'center', marginBottom: 15, elevation: 3, borderWidth: 1.5, borderColor: 'transparent' },
  iconCircle: { width: 50, height: 50, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  cardMain: { flex: 1, marginLeft: 15 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  cardSub: { fontSize: 13, color: '#AAA', marginTop: 2 },
  boxRight: { alignItems: 'center', backgroundColor: '#F8F9FB', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, minWidth: 65 },
  labelSmall: { fontSize: 9, color: '#AAA', textTransform: 'uppercase', fontWeight: 'bold' },
  valSmall: { fontSize: 11, fontWeight: 'bold', color: '#333', marginTop: 2 },

  locationContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 20, marginBottom: 25, elevation: 3, borderWidth: 1.5, borderColor: '#F0F0F0' },
  locationIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFEBEE', justifyContent: 'center', alignItems: 'center' },
  locationTextContainer: { flex: 1, marginLeft: 12 },
  locationLabel: { fontSize: 12, color: '#888', marginBottom: 2, fontWeight: 'bold' },
  locationValue: { fontSize: 14, fontWeight: 'bold', color: '#333' },
  locationBtnEdit: { backgroundColor: '#F0F7FF', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12 },
  locationBtnText: { color: '#0084FF', fontSize: 13, fontWeight: 'bold' },
  
  gpsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  gpsText: { fontSize: 12, color: '#0084FF', fontWeight: 'bold', marginLeft: 4 },

  selectedBorderBlue: { borderColor: '#0084FF' },

  servisCard: { backgroundColor: '#fff', padding: 20, borderRadius: 22, flexDirection: 'row', alignItems: 'center', marginBottom: 15, elevation: 4, borderWidth: 1.5, borderColor: 'transparent' },
  radioCircle: { width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: '#DDD', justifyContent: 'center', alignItems: 'center' },
  radioActive: { borderColor: '#0084FF' },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#0084FF' },
  servisInfo: { flex: 1, marginLeft: 15 },
  servisName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  timeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  timeText: { fontSize: 13, color: '#AAA', marginLeft: 4 },
  servisPrice: { fontSize: 16, fontWeight: 'bold', color: '#000' },

  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  dateGridItem: { width: '23%', backgroundColor: '#fff', paddingVertical: 15, borderRadius: 18, alignItems: 'center', marginBottom: 12, elevation: 3, borderWidth: 1.5, borderColor: 'transparent' },
  dayText: { fontSize: 11, color: '#AAA', marginBottom: 4, textTransform: 'uppercase' },
  numText: { fontSize: 13, fontWeight: 'bold', color: '#333' },
  timeGridItem: { width: '23%', backgroundColor: '#fff', paddingVertical: 15, borderRadius: 15, alignItems: 'center', marginBottom: 12, elevation: 2, borderWidth: 1.5, borderColor: 'transparent' },
  timeTextGrid: { fontWeight: 'bold', fontSize: 14, color: '#333' },

  summaryCard: { backgroundColor: '#fff', padding: 20, borderRadius: 22, marginBottom: 25, elevation: 3 },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 15 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingVertical: 12 },
  summaryLabel: { fontSize: 14, color: '#888', fontWeight: '500' },
  summaryValue: { fontSize: 14, color: '#000', fontWeight: 'bold' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 15, marginTop: 5 },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#000' },
  totalValue: { fontSize: 18, fontWeight: 'bold', color: '#000' },
  
  payCard: { backgroundColor: '#fff', padding: 18, borderRadius: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 12, elevation: 2, borderWidth: 1.5, borderColor: 'transparent' },
  payIconBox: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  payInfo: { flex: 1, marginLeft: 10 },
  payTitle: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  paySub: { fontSize: 12, color: '#AAA', marginTop: 2 },
  payArrow: { fontSize: 18, color: '#CCC', fontWeight: 'bold' },
  
  // STYLE MODAL QRIS & VIRTUAL ACCOUNT
  overlayQris: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalQrisBox: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 30, alignItems: 'center', elevation: 10 },
  qrisHeader: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', alignItems: 'center', marginBottom: 20 },
  qrisTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  qrisSubTitle: { fontSize: 14, color: '#888', marginTop: 10 },
  qrisPriceTag: { fontSize: 32, fontWeight: 'bold', color: '#0084FF', marginBottom: 25 },
  qrisImageContainer: { padding: 15, backgroundColor: '#fff', borderRadius: 20, elevation: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, marginBottom: 25 },
  qrisImage: { width: 220, height: 220 },
  qrisInstruction: { fontSize: 13, color: '#666', textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },

  vaContainer: { backgroundColor: '#F0F7FF', padding: 25, borderRadius: 20, width: '100%', alignItems: 'center', marginBottom: 20 },
  vaBankLabel: { fontSize: 18, fontWeight: 'bold', color: '#000051', marginBottom: 10 },
  vaNumber: { fontSize: 26, fontWeight: 'bold', color: '#0084FF', letterSpacing: 2, marginBottom: 15 },

  secureRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10, marginBottom: 20 },
  secureText: { fontSize: 11, color: '#AAA', marginLeft: 6 },

  successContainer: { flex: 1, backgroundColor: '#FFF', padding: 30, justifyContent: 'center', alignItems: 'center' },
  successIconCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#4CAF50', justifyContent: 'center', alignItems: 'center', marginBottom: 25, elevation: 5, shadowColor: '#4CAF50', shadowOpacity: 0.3, shadowRadius: 10 },
  successTitle: { fontSize: 22, fontWeight: 'bold', color: '#111', marginBottom: 8 },
  successSub: { fontSize: 15, color: '#999', marginBottom: 15 },
  successPrice: { fontSize: 28, fontWeight: 'bold', color: '#000', marginBottom: 20 },
  successSecureRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 40 },
  successSecureText: { color: '#4CAF50', fontWeight: '600', marginLeft: 6, fontSize: 14 },
  btnDashboard: { backgroundColor: '#0084FF', width: '100%', padding: 18, borderRadius: 15, alignItems: 'center', elevation: 3 },
  btnDashboardText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  footer: { padding: 25 },
  btnBlue: { backgroundColor: '#0084FF', padding: 20, borderRadius: 20, alignItems: 'center', elevation: 5 },
  btnBlueText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});