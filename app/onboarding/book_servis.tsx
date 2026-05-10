import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function BookServisScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* 1. Area Ikon (Bagian Atas) */}
      <View style={styles.iconContainer}>
        <View style={styles.iconSquircle}>
          {/* Pakai ikon kalender putih */}
          <Image 
            source={{ uri: 'https://img.icons8.com/ios-filled/100/ffffff/calendar-plus.png' }} 
            style={styles.calendarIcon}
          />
        </View>
      </View>

      {/* 2. Area Teks (Tengah) */}
      <View style={styles.textContainer}>
        <Text style={styles.title}>Booking Servis Mudah</Text>
        <Text style={styles.subtitle}>
          Pesan jadwal servis kendaraan Anda kapan saja, di mana saja. Pilih bengkel terpercaya terdekat.
        </Text>
      </View>

      {/* 3. Pagination Dots */}
      <View style={styles.pagination}>
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>

      {/* 4. Tombol Navigasi (Bawah) */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={styles.nextButton} 
          onPress={() => router.push('/onboarding/emergency')}
        >
          <Text style={styles.nextButtonText}>Lanjut ➔</Text>
        </TouchableOpacity>

       <TouchableOpacity 
  style={styles.skipButton} 
  onPress={() => router.replace('/auth/login')} // <--- PASTIKAN PAKAI /auth/login
>
  <Text style={styles.skipText}>Lewati</Text>
</TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconContainer: {
    flex: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },
  iconSquircle: {
    width: 150,
    height: 150,
    backgroundColor: '#007AFF',
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    // Efek Shadow
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  calendarIcon: {
    width: 80,
    height: 80,
  },
  textContainer: {
    flex: 2,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 15,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  pagination: {
    flex: 0.5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 5,
  },
  dotActive: {
    width: 25,
    backgroundColor: '#007AFF',
  },
  buttonContainer: {
    flex: 2,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextButton: {
    width: '100%',
    backgroundColor: '#007AFF',
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  skipButton: {
    padding: 10,
  },
  skipText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
  },
});