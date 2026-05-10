import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HistoryScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* ... Ikon dan Teks Riwayat Servis ... */}
      <View style={styles.iconContainer}>
         <View style={styles.iconSquircle}>
           <Image 
             source={{ uri: 'https://img.icons8.com/ios-filled/100/ffffff/time-machine.png' }} 
             style={styles.icon} 
           />
         </View>
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.title}>Riwayat Servis</Text>
        <Text style={styles.subtitle}>Pantau semua riwayat servis kendaraan Anda dengan mudah dalam satu aplikasi.</Text>
      </View>

      <View style={styles.pagination}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
      </View>

      {/* --- TOMBOL YANG HARUS DIPERBAIKI --- */}
      <TouchableOpacity 
  style={styles.nextButton} 
  onPress={() => router.replace('/auth/login')} 
>
  <Text style={styles.nextButtonText}>Mulai Sekarang</Text>
</TouchableOpacity>
    </View>
  );
}

// ... Pastikan Styles tetap ada di bawah ...
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', alignItems: 'center', paddingTop: '20%' },
  iconContainer: { flex: 3, justifyContent: 'center' },
  iconSquircle: { width: 160, height: 160, backgroundColor: '#007AFF', borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  icon: { width: 90, height: 90 },
  textContainer: { flex: 2, width: '85%', alignItems: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 24 },
  pagination: { flex: 1, flexDirection: 'row' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E0E0E0', marginHorizontal: 8 },
  dotActive: { width: 32, backgroundColor: '#007AFF' },
  nextButton: { width: '85%', height: 60, backgroundColor: '#007AFF', borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginBottom: 40 },
  nextButtonText: { fontSize: 20, fontWeight: 'bold', color: '#fff' }
});