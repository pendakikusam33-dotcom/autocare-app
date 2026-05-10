import { useRouter } from 'expo-router';
import { addDoc, collection } from 'firebase/firestore';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseconfig';

export default function AddCarScreen() {
  const [carName, setCarName] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const router = useRouter();

  const handleAddCar = async () => {
    try {
      const user = auth.currentUser;
      if (user) {
        await addDoc(collection(db, "cars"), {
          userId: user.uid,
          name: carName,
          plate: plateNumber,
          lastService: new Date().toISOString()
        });
        router.back(); // Kembali ke dashboard
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Daftarkan Mobil</Text>
      <TextInput style={styles.input} placeholder="Nama Mobil (Contoh: Avanza)" value={carName} onChangeText={setCarName} />
      <TextInput style={styles.input} placeholder="Nomor Plat (Contoh: Z 1234 AB)" value={plateNumber} onChangeText={setPlateNumber} />
      <TouchableOpacity style={styles.button} onPress={handleAddCar}>
        <Text style={styles.buttonText}>Simpan Kendaraan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#0056D2', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 10, marginBottom: 15 },
  button: { backgroundColor: '#0056D2', padding: 18, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold' }
});