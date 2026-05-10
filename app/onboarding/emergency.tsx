import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function EmergencyScreen() {
  const router = useRouter();

  const handleNext = () => {
    // Navigasi ke halaman onboarding ketiga (History)
    router.push('/onboarding/history');
  };

  return (
    <View style={styles.container}>
      {/* 1. Ikon Emergency */}
      <View style={styles.iconContainer}>
        <View style={styles.iconSquircle}>
          <Image 
            source={{ uri: 'https://img.icons8.com/ios/100/ffffff/siren.png' }}
            style={styles.sirenIcon}
          />
        </View>
      </View>

      {/* 2. Teks */}
      <View style={styles.textContainer}>
        <Text style={styles.title}>Bantuan Darurat</Text>
        <Text style={styles.subtitle}>
          Butuh bantuan di jalan? Layanan emergency kami siap membantu Anda 24/7 di mana saja.
        </Text>
      </View>

      {/* 3. Pagination (Halaman 2 aktif) */}
      <View style={styles.pagination}>
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
      </View>

      {/* 4. Tombol */}
      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>Lanjut ➔</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.skipContainer} onPress={() => router.replace('/')}>
        <Text style={styles.skipText}>Lewati</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    paddingTop: '20%',
  },
  iconContainer: {
    flex: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconSquircle: {
    width: 160,
    height: 160,
    backgroundColor: '#007AFF', 
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sirenIcon: {
    width: 90,
    height: 90,
  },
  textContainer: {
    flex: 2,
    width: '85%',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 20,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  pagination: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 8,
  },
  dotActive: {
    width: 32,
    backgroundColor: '#007AFF',
  },
  nextButton: {
    width: '85%',
    height: 60,
    backgroundColor: '#007AFF',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  nextButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  skipContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 18,
    color: '#888',
    fontWeight: 'bold',
  },
});