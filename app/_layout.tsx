import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router'; // TAMBAH useRootNavigationState
import * as SplashScreen from 'expo-splash-screen';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { LogBox } from 'react-native';
import { auth, db } from '../firebaseconfig';
SplashScreen.preventAutoHideAsync();

// Jurus bungkam terminal dari warning yang nggak penting
LogBox.ignoreLogs([
  'setLayoutAnimationEnabledExperimental',
  'SafeAreaView has been deprecated',
]);
export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  
  // FIX UTAMA: Sensor ngecek apakah peta navigasi Expo udah siap dipakai
  const rootNavigationState = useRootNavigationState(); 

  const [isAuthReady, setIsAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  // 1. Satpam Firebase (Ngecek KTP & Jabatan)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          if (userDoc.exists()) {
            setUserRole(userDoc.data().role?.toLowerCase() || 'pelanggan');
          } else {
            setUserRole('pelanggan'); // Jaga-jaga kalau data Firestore kosong
          }
        } catch (error) {
          console.error("Gagal ambil role:", error);
          setUserRole('pelanggan');
        }
      } else {
        setUserRole(null);
      }
      
      setUser(currentUser);
      setIsAuthReady(true);
    });
    
    return unsubscribe;
  }, []);

  // 2. Mesin Pengarah Halaman Otomatis
  useEffect(() => {
    // 🛑 STOP DISINI kalau Firebase belum selesai ngecek, ATAU Navigasi Expo belum siap!
    if (!isAuthReady || !rootNavigationState?.key) return;

    const safeSegments = segments as string[];
    const currentSegment = safeSegments[0];
    const inAuthGroup = currentSegment === 'auth';
    const isAtOnboarding = safeSegments.length === 0 || currentSegment === 'index' || currentSegment === 'onboarding'; 

    if (user && userRole) {
      // JIKA UDAH LOGIN: Arahin ke Dashboard sesuai rolenya
      if (inAuthGroup || isAtOnboarding) {
        if (userRole === 'bengkel') {
          router.replace('/bengkel-dashboard' as any);
        } else {
          router.replace('/(tabs)' as any);
        }
      }
    } else if (!user) {
      // JIKA BELUM LOGIN: Paksa ke Login
      if (!inAuthGroup && !isAtOnboarding) {
        router.replace('/auth/login' as any);
      }
    }

    // Kalau semua pengalihan udah beres, baru matiin layar loadingnya
    const hideSplash = async () => {
      await SplashScreen.hideAsync();
    };
    hideSplash();

  }, [isAuthReady, user, userRole, segments, rootNavigationState]); // Sensor dimasukin kesini

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" /> 
      <Stack.Screen name="auth/login" />
      {/* HAPUS <Stack.Screen name="auth/register" /> DAN GANTI JADI 2 INI: */}
      <Stack.Screen name="auth/register-pelanggan" />
      <Stack.Screen name="auth/register-bengkel" />
      
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="bengkel-dashboard" /> 
      <Stack.Screen name="booking" />
      <Stack.Screen name="add-vehicle" />
      <Stack.Screen name="customer-service" />
    </Stack>
  );
}