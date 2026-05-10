import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp
} from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import ImageViewer from 'react-native-image-zoom-viewer';
import { auth, db } from '../firebaseconfig';

const { width } = Dimensions.get('window');

export default function ChatScreen() {
  const router = useRouter();
  const user = auth.currentUser;
  
  const { id, name } = useLocalSearchParams(); 
  
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [viewerImage, setViewerImage] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  
  const scrollViewRef = useRef<ScrollView>(null);

  // --- 1. SYNC PESAN REAL-TIME ---
  useEffect(() => {
    if (!id) return;

    const q = query(
      collection(db, "chats", String(id), "messages"),
      orderBy("createdAt", "asc")
    );

    const unsub = onSnapshot(q, (snap) => {
      const fetchedMessages = snap.docs.map(doc => ({ 
        id: doc.id, 
        ...(doc.data() as any) 
      }));
      
      setMessages(fetchedMessages);
      setLoading(false);
      
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);
    });

    return () => unsub();
  }, [id]);

  // --- 2. FUNGSI AMBIL GAMBAR ---
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Izin Ditolak", "Butuh izin galeri untuk mengirim foto.");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.5, 
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  // --- 3. FUNGSI UPLOAD KE IMGBB ---
  const uploadImageAsync = async (uri: string) => {
    // 🔥 MASUKAN API KEY IMGBB LU DISINI 🔥
    const IMGBB_API_KEY = "63a390212174479086f47506e9ca07f0"; 

    const formData = new FormData();
    formData.append('image', {
      uri: uri,
      type: 'image/jpeg',
      name: `chat_${Date.now()}.jpg`,
    } as any);

    try {
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();
      if (data && data.data && data.data.url) {
        return data.data.url; 
      } else {
        throw new Error("Gagal dapat URL ImgBB");
      }
    } catch (error) {
      console.error("ImgBB Error:", error);
      throw error;
    }
  };

  // --- 4. FUNGSI KIRIM PESAN ---
  const sendMessage = async () => {
    if (inputText.trim() === '' && !selectedImage) return;

    setIsSending(true);
    try {
      let imageUrl = null;
      if (selectedImage) {
        imageUrl = await uploadImageAsync(selectedImage);
      }

      await addDoc(collection(db, "chats", String(id), "messages"), {
        text: inputText.trim() || null,
        image: imageUrl, 
        senderId: user?.uid,
        createdAt: serverTimestamp(),
      });

      setInputText('');
      setSelectedImage(null);
      scrollViewRef.current?.scrollToEnd({ animated: true });
    } catch (error) {
      console.error(error);
      Alert.alert("Gagal", "Pesan tidak terkirim. Cek koneksi.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.headerNavy}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{name || 'Chat'}</Text>
          <Text style={styles.headerSub}>Online</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* FIX KEYBOARD ANDROID: Ganti behavior jadi 'height' dan kasih Offset */}
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 25}
      >
        <ScrollView 
          ref={scrollViewRef}
          contentContainerStyle={styles.chatArea}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled" // Biar keyboard tetep nutup kalau layar di-klik
        >
          {loading ? (
            <ActivityIndicator color="#000051" style={{ marginTop: 20 }} />
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === user?.uid;
              let timeString = '';
              if (msg.createdAt) {
                const date = msg.createdAt.toDate ? msg.createdAt.toDate() : new Date();
                timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
              }

              return (
                <View key={msg.id} style={[styles.messageRow, isMe ? styles.rowRight : styles.rowLeft]}>
                  <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                    
                    {/* LOGIKA GAMBAR DISEDERHANAKAN BIAR GAMPANG DIKLIK */}
                    {msg.image && (
                      <TouchableOpacity 
                        activeOpacity={0.8} 
                        onPress={() => setViewerImage(String(msg.image))}
                        style={{ marginBottom: 5 }}
                      >
                        <Image 
                          source={{ uri: String(msg.image) }} 
                          style={styles.msgImage} 
                        />
                      </TouchableOpacity>
                    )}

                    {msg.text && (
                      <Text style={[styles.msgText, isMe ? styles.textMe : styles.textThem]}>
                        {msg.text}
                      </Text>
                    )}
                    
                    <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeThem]}>
                      {timeString || '...'}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {selectedImage && (
          <View style={styles.previewContainer}>
            <Image source={{ uri: selectedImage }} style={styles.previewImg} />
            <TouchableOpacity style={styles.closePreview} onPress={() => setSelectedImage(null)}>
              <Ionicons name="close-circle" size={26} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.attachBtn} onPress={pickImage}>
            <Ionicons name="image-outline" size={26} color="#0084FF" />
          </TouchableOpacity>
          
          <TextInput
            style={styles.textInput}
            placeholder="Ketik pesan..."
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          
          <TouchableOpacity 
            style={[styles.sendBtn, (inputText.trim() !== '' || selectedImage) && styles.sendBtnActive]} 
            onPress={sendMessage}
            disabled={isSending || (inputText.trim() === '' && !selectedImage)}
          >
            {isSending ? <ActivityIndicator color="#FFF" size="small" /> : <Ionicons name="send" size={18} color="#FFF" />}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* MODAL ZOOM GAMBAR WHATSAPP STYLE */}
      <Modal visible={!!viewerImage} transparent={true} animationType="fade">
        <ImageViewer
          imageUrls={[{ url: viewerImage || '' }]}
          enableSwipeDown={true}
          onSwipeDown={() => setViewerImage(null)}
          renderIndicator={() => <View />}
          renderHeader={() => (
            <TouchableOpacity style={styles.closeFullScreenBtn} onPress={() => setViewerImage(null)}>
              <Ionicons name="close" size={30} color="#FFF" />
            </TouchableOpacity>
          )}
        />
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6F8' },
  headerNavy: { backgroundColor: '#000051', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomLeftRadius: 25, borderBottomRightRadius: 25, elevation: 5 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  headerInfo: { flex: 1, alignItems: 'center' },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  headerSub: { color: '#4CAF50', fontSize: 11, marginTop: 2, fontWeight: 'bold' },
  chatArea: { padding: 20, paddingBottom: 20 }, // Kurangi padding bawah biar gak kejauhan
  messageRow: { flexDirection: 'row', marginBottom: 12, width: '100%' },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', padding: 8, borderRadius: 18, elevation: 1 },
  bubbleMe: { backgroundColor: '#0084FF', borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: '#FFFFFF', borderBottomLeftRadius: 4 },
  msgText: { fontSize: 15, lineHeight: 20, paddingHorizontal: 5, marginTop: 2 },
  textMe: { color: '#FFFFFF' },
  textThem: { color: '#333333' },
  msgImage: { width: width * 0.65, height: 250, borderRadius: 12, backgroundColor: '#EFEFEF' }, // Hapus zIndex dan posisi aneh
  timeText: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end', paddingHorizontal: 5 },
  timeMe: { color: 'rgba(255,255,255,0.7)' },
  timeThem: { color: '#AAAAAA' },
  inputContainer: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#FFFFFF', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#EEEEEE' },
  attachBtn: { width: 45, height: 45, justifyContent: 'center', alignItems: 'center' },
  textInput: { flex: 1, backgroundColor: '#F5F6F8', borderRadius: 22, paddingHorizontal: 15, paddingTop: 10, paddingBottom: 10, maxHeight: 100, fontSize: 15, borderWidth: 1, borderColor: '#E0E0E0' },
  sendBtn: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#CCCCCC', justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  sendBtnActive: { backgroundColor: '#0084FF' },
  previewContainer: { padding: 15, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EEE', flexDirection: 'row', alignItems: 'center' },
  previewImg: { width: 70, height: 70, borderRadius: 10, borderWidth: 1, borderColor: '#DDD' },
  closePreview: { position: 'absolute', top: 5, left: 75 },
  closeFullScreenBtn: { position: 'absolute', top: 40, left: 20, zIndex: 9999, padding: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 30 }
});