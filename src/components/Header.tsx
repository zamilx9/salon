import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Theme } from '../styles/theme';

interface HeaderProps {
  isAdmin: boolean;
  setIsAdmin: (admin: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({ isAdmin, setIsAdmin }) => {
  return (
    <View style={styles.container}>
      <View style={styles.brandContainer}>
        <Text style={styles.logoSymbol}>✦</Text>
        <View>
          <Text style={styles.brandTitle}>A U R A</Text>
          <Text style={styles.brandSubtitle}>SALON & SPA CO.</Text>
        </View>
      </View>

      {/* Modern Capsule Sliding Switcher */}
      <View style={styles.capsuleContainer}>
        <Pressable
          onPress={() => setIsAdmin(false)}
          style={[styles.capsuleTab, !isAdmin && styles.capsuleTabActive]}
        >
          <Text style={[styles.capsuleText, !isAdmin && styles.capsuleTextActive]}>
            Bookings
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setIsAdmin(true)}
          style={[styles.capsuleTab, isAdmin && styles.capsuleTabActive]}
        >
          <Text style={[styles.capsuleText, isAdmin && styles.capsuleTextActive]}>
            Operations
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    backgroundColor: Theme.colors.bg
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  logoSymbol: {
    fontSize: 24,
    color: Theme.colors.accent,
    lineHeight: 24
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    letterSpacing: 3
  },
  brandSubtitle: {
    fontSize: 8,
    fontWeight: '500',
    color: Theme.colors.accent,
    letterSpacing: 2,
    marginTop: -2
  },
  capsuleContainer: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.card,
    borderRadius: 99,
    padding: 3,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    width: 200
  },
  capsuleTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center'
  },
  capsuleTabActive: {
    backgroundColor: Theme.colors.accent
  },
  capsuleText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.textSecondary
  },
  capsuleTextActive: {
    color: '#0F0F11',
    fontWeight: '700'
  }
});
