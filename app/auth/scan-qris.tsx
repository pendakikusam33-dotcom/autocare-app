import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { doc, getDoc, increment, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../../firebaseconfig'; // <-- Sesuaikan path-nya

export default function ScanQRIS() {
  const router = useRouter();
  const user = auth.currentUser;
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  // 1. Minta Izin Kamera pas Layar Dibuka
  useEffect(() => {
    (async () => {
      if (!permission?.granted) {
        await requestPermission();
      }
    })();
  }, []);

  // 2. Fungsi Eksekusi Pembayaran Sukses (LOGIKA UTAMA)
  const handlePembayaranSukses = async (bengkelId: string, nominal: number) => {
    if (!user) return;
    setLoading(true);

    try {
      // a. Cek data bengkel dulu (buat mastiin nominal yang kita bayar bener)
      const bengkelSnap = await getDoc(doc(db, "users", bengkelId));
      if (!bengkelSnap.exists()) {
        throw new Error("Bengkel tidak ditemukan.");
      }
      const dataBengkel = bengkelSnap.data();

      // b. Jalankan Transaksi: Tambah Saldo Bengkel
      const bengkelRef = doc(db, "users", bengkelId);
      await updateDoc(bengkelRef, {
        saldo: increment(nominal) // Otomatis nambahin nominal ke saldo Firebase
      });

      // c. (Opsional) Lu bisa tambahin kodingan buat nyatat riwayat transaksi di sini
      // ... misal bikin document baru di collection "transactions" ...

      // d. Tampilkan Bukti Berhasil
      Alert.alert(
        "Pembayaran Berhasil!",
        `Anda telah membayar Rp ${nominal.toLocaleString('id-ID')} ke ${dataBengkel.name}.`,
        [{ text: "Lanjut", onPress: () => router.push('/(tabs)/history' as any) }]
      );

    } catch (error: any) {
      Alert.alert("Gagal!", error.message);
      setScanned(false); // Biar bisa scan ulang
    } finally {
      setLoading(false);
    }
  };

  // 3. Fungsi pas Kamera Berhasil Nge-scan Kode
  const handleBarCodeScanned = ({ type, data }: { type: string, data: string }) => {
    // Biar gak nge-scan berkali-kali pas data lagi diproses
    if (scanned || loading) return;
    setScanned(true);

    try {
      // a. Ambil data JSON dari QR Code-nya dan ubah jadi objek
      const qrData = JSON.parse(data);

      // b. Validasi apakah ini QRIS Dynamic buatan aplikasi kita
      if (qrData.tipe !== 'AUTOCARE_QRIS_DYNAMIC') {
        throw new Error("QR Code tidak valid atau bukan QRIS AutoCare.");
      }

      const { bengkelId, namaBengkel, totalHarga } = qrData;

      // c. Munculin Konfirmasi Bayar biar nggak salah transfer
      Alert.alert(
        "Konfirmasi Pembayaran",
        `Bayar Rp ${totalHarga.toLocaleString('id-ID')} ke ${namaBengkel}?`,
        [
          { text: "Batal", onPress: () => setScanned(false), style: "cancel" },
          { text: "Ya, Bayar", onPress: () => handlePembayaranSukses(bengkelId, totalHarga) }
        ]
      );

    } catch (error) {
      // Kalau QR Codenya isinya ngawur atau bukan JSON
      Alert.alert("Error!", "Format QR Code tidak dikenali.");
      setScanned(false);
    }
  };

  // 4. Handle Jikalau Izin Kamera Ditolak
  if (!permission) {
    return <View style={styles.container}><Text>Meminta izin kamera...</Text></View>;
  }
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={{ textAlign: 'center', color: '#fff', marginBottom: 20 }}>
          Aplikasi butuh izin kamera buat scan QRIS.
        </Text>
        <TouchableOpacity style={styles.btnSave} onPress={requestPermission}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Beri Izin</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 5. Render Layar Kamera
  return (
    <View style={styles.container}>
      <CameraView
  style={StyleSheet.absoluteFillObject}
  facing='back'
  onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
  barcodeScannerSettings={{
    barcodeTypes: ["qr"],
  }}
/>

      {/* --- UI OVERLAY (Kotak Target Scan) --- */}
      <View style={styles.overlay}>
        <View style={styles.unfocusedContainer}></View>
        <View style={styles.focusedContainer}>
          <View style={styles.unfocusedContainer}></View>
          {/* Kotak Transparan Tengah */}
          <View style={styles.focusedTarget}>
            {/* Sudut-sudut kotak scan (biar kelihatan pro) */}
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
          </View>
          <View style={styles.unfocusedContainer}></View>
        </View>
        <View style={styles.unfocusedContainer}></View>
      </View>

      {/* --- Tombol Back & Teks --- */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.notifBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={26} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Scan QRIS Bengkel</Text>
      </View>
      <View style={styles.bottomBar}>
        <Text style={styles.instruction}>Posisikan QR Code bengkel di dalam kotak.</Text>
      </View>
    </View>
  );
}

// === STYLE NYA GUE CONTEK DARI DESAIN LU ===
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  topBar: { position: 'absolute', top: 50, left: 20, flexDirection: 'row', alignItems: 'center', zIndex: 10 },
  title: { fontSize: 18, color: '#fff', fontWeight: 'bold', marginLeft: 15 },
  notifBtn: { width: 45, height: 45, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  bottomBar: { position: 'absolute', bottom: 60, zIndex: 10, paddingHorizontal: 30 },
  instruction: { color: '#fff', fontSize: 14, textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 10, borderRadius: 10 },
  btnSave: { backgroundColor: '#4CAF50', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 25, elevation: 3 },
  // UI Overlay Scan
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  unfocusedContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  focusedContainer: { flex: 6, flexDirection: 'row' },
  focusedTarget: { flex: 6, position: 'relative', borderWidth: 1, borderColor: '#fff', backgroundColor: 'transparent' },
  corner: { position: 'absolute', width: 20, height: 20, borderColor: '#4CAF50', borderWidth: 3 },
  cornerTopLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTopRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
});