import React, { useState } from 'react';
import { StyleSheet, View, SafeAreaView, Platform } from 'react-native';
import { SalonProvider } from '../context/SalonContext';
import { Theme } from '../styles/theme';
import { Header } from '../components/Header';
import { Toast } from '../components/Toast';
import { ClientBooking } from '../screens/ClientBooking';
import { AdminDashboard } from '../screens/AdminDashboard';

export default function App() {
  return (
    <SalonProvider>
      <MainAppStructure />
    </SalonProvider>
  );
}

function MainAppStructure() {
  const [isAdmin, setIsAdmin] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Animated simulated iOS SMS / Email toasts */}
        <Toast />

        {/* Global branding header with views switcher */}
        <Header isAdmin={isAdmin} setIsAdmin={setIsAdmin} />

        {/* Primary Screen Switcher */}
        <View style={styles.contentContainer}>
          {!isAdmin ? <ClientBooking /> : <AdminDashboard />}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.bg
  },
  container: {
    flex: 1,
    backgroundColor: Theme.colors.bg,
    alignItems: 'center'
  },
  contentContainer: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 800 : '100%',
    backgroundColor: Theme.colors.bg
  }
});
