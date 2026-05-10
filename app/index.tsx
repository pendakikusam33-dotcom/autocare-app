import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Booking Servis Mudah',
    description: 'Pesan jadwal servis kendaraan Anda kapan saja, di mana saja. Pilih bengkel terpercaya terdekat.',
    icon: 'calendar'
  },
  {
    id: '2',
    title: 'Pantau Riwayat Servis',
    description: 'Simpan semua data perawatan kendaraan Anda secara digital dan terorganisir.',
    icon: 'time'
  },
  {
    id: '3',
    title: 'Estimasi Biaya Akurat',
    description: 'Dapatkan rincian estimasi biaya sebelum melakukan servis agar budget tetap aman.',
    icon: 'calculator'
  }
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      (flatListRef.current as any).scrollToIndex({ index: currentIndex + 1 });
    } else {
      router.replace('/auth/login'); 
    }
  };

  const handleSkip = () => {
    router.replace('/auth/login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            {/* Ikon Besar Biru */}
            <View style={styles.iconContainer}>
              <View style={styles.blueBox}>
                <Ionicons name={item.icon as any} size={80} color="#fff" />
              </View>
            </View>
            
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        {/* Progress Bar Lonjong */}
        <View style={styles.indicatorContainer}>
          {SLIDES.map((_, i) => (
            <View 
              key={i} 
              style={[
                styles.indicator, 
                currentIndex === i ? styles.activeIndicator : styles.inactiveIndicator
              ]} 
            />
          ))}
        </View>

        {/* Tombol Lanjut */}
        <TouchableOpacity style={styles.buttonLanjut} onPress={handleNext}>
          <Text style={styles.buttonText}>
            {currentIndex === SLIDES.length - 1 ? "Mulai" : "Lanjut"}
          </Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 10 }} />
        </TouchableOpacity>

        {/* Tombol Lewati */}
        <TouchableOpacity style={styles.buttonLewati} onPress={handleSkip}>
          <Text style={styles.lewatiText}>Lewati</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  slide: { width, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  
  iconContainer: { marginBottom: 50 },
  blueBox: { 
    width: 150, 
    height: 150, 
    backgroundColor: '#007AFF', 
    borderRadius: 35, 
    justifyContent: 'center', 
    alignItems: 'center',
    // Shadow untuk efek kedalaman
    elevation: 10,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },

  title: { 
    fontSize: 28, 
    fontWeight: 'bold', 
    color: '#000', 
    textAlign: 'center',
    marginBottom: 20
  },
  description: { 
    fontSize: 14, 
    color: '#666', 
    textAlign: 'center', 
    lineHeight: 22,
    paddingHorizontal: 10
  },

  footer: { 
    paddingHorizontal: 30, 
    paddingBottom: 50, 
    alignItems: 'center' 
  },
  
  indicatorContainer: { 
    flexDirection: 'row', 
    marginBottom: 40, 
    alignItems: 'center' 
  },
  indicator: { 
    height: 8, 
    borderRadius: 4, 
    marginHorizontal: 4 
  },
  activeIndicator: { 
    backgroundColor: '#007AFF', 
    width: 45 // Lebih panjang sesuai desain
  },
  inactiveIndicator: { 
    backgroundColor: '#D9D9D9', 
    width: 12 
  },

  buttonLanjut: { 
    backgroundColor: '#007AFF', 
    width: '100%',
    paddingVertical: 18, 
    borderRadius: 15, 
    flexDirection: 'row',
    justifyContent: 'center', 
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  
  buttonLewati: { marginTop: 20, padding: 10 },
  lewatiText: { color: '#888', fontSize: 16, fontWeight: '600' }
});