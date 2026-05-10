import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
      tabBarActiveTintColor: '#007AFF', 
      headerShown: false,
      tabBarStyle: { height: 60, paddingBottom: 10 } 
    }}>
      
      {/* 1. HOME HARUS PALING ATAS (index.tsx) */}
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: 'Home', 
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" size={24} color={color} /> 
        }} 
      />

      {/* 2. BOOKING */}
      <Tabs.Screen 
        name="booking_list" 
        options={{ 
          title: 'Booking', 
          tabBarIcon: ({ color }) => <Ionicons name="calendar-outline" size={24} color={color} /> 
        }} 
      />

      {/* 3. RIWAYAT */}


      {/* 4. PROFIL PALING BAWAH (profile.tsx) */}
      <Tabs.Screen 
        name="profile" 
        options={{ 
          title: 'Profil', 
          tabBarIcon: ({ color }) => <Ionicons name="person-outline" size={24} color={color} /> 
        }} 
      />
      
    </Tabs>
  );
}