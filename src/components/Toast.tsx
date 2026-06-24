import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated, Pressable, Platform } from 'react-native';
import { Theme } from '../styles/theme';
import { useSalon } from '../context/SalonContext';

export const Toast: React.FC = () => {
  const { activeNotification, clearActiveNotification } = useSalon();
  const slideAnim = useRef(new Animated.Value(-150)).current;

  useEffect(() => {
    if (activeNotification) {
      // Slide down
      Animated.spring(slideAnim, {
        toValue: Platform.OS === 'web' ? 20 : 50, // offset from top
        useNativeDriver: true,
        tension: 80,
        friction: 8
      }).start();

      // Auto dismiss after 6 seconds
      const timer = setTimeout(() => {
        handleDismiss();
      }, 7000);

      return () => clearTimeout(timer);
    }
  }, [activeNotification]);

  const handleDismiss = () => {
    Animated.timing(slideAnim, {
      toValue: -150,
      duration: 300,
      useNativeDriver: true
    }).start(() => {
      clearActiveNotification();
    });
  };

  if (!activeNotification) return null;

  const isSMS = activeNotification.type === 'sms';

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY: slideAnim }] }]}>
      <View style={[styles.notificationCard, isSMS ? styles.smsCard : styles.emailCard]}>
        {/* Top Accent Bar */}
        <View style={[styles.accentBar, isSMS ? styles.smsAccent : styles.emailAccent]} />
        
        <View style={styles.contentRow}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>{isSMS ? '💬' : '✉️'}</Text>
          </View>

          <View style={styles.textContainer}>
            <View style={styles.headerRow}>
              <Text style={styles.appTitle}>
                {isSMS ? 'MESSAGES • AURA SALON' : 'MAIL • RECIPIENT'}
              </Text>
              <Text style={styles.timeText}>just now</Text>
            </View>
            <Text style={styles.titleText}>{activeNotification.title}</Text>
            <Text style={styles.bodyText} numberOfLines={3}>
              {activeNotification.body}
            </Text>
          </View>

          <Pressable onPress={handleDismiss} style={styles.closeButton}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        {isSMS && (
          <View style={styles.smsResponsePreview}>
            <View style={styles.pillActive}>
              <Text style={styles.pillActiveText}>Tap to confirm appointment (1-click)</Text>
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: '5%',
    right: '5%',
    width: '90%',
    zIndex: 9999,
    alignSelf: 'center',
    maxWidth: 500
  },
  notificationCard: {
    backgroundColor: 'rgba(24, 24, 28, 0.95)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...Theme.shadows.premium,
    // Blur-like shadow for glassmorphic effect
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 15
  },
  smsCard: {
    borderLeftWidth: 4,
    borderLeftColor: Theme.colors.success
  },
  emailCard: {
    borderLeftWidth: 4,
    borderLeftColor: Theme.colors.accent
  },
  accentBar: {
    height: 3,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16
  },
  smsAccent: {
    backgroundColor: Theme.colors.success
  },
  emailAccent: {
    backgroundColor: Theme.colors.accent
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start'
  },
  iconContainer: {
    backgroundColor: '#1E1E22',
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2D2D34'
  },
  icon: {
    fontSize: 18
  },
  textContainer: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 8
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2
  },
  appTitle: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    letterSpacing: 1
  },
  timeText: {
    fontSize: 9,
    color: '#6E6E73'
  },
  titleText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 2
  },
  bodyText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 16
  },
  closeButton: {
    padding: 4,
    marginTop: -4
  },
  closeText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontWeight: '600'
  },
  smsResponsePreview: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#25252A',
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'center'
  },
  pillActive: {
    backgroundColor: 'rgba(74, 222, 128, 0.1)',
    borderColor: 'rgba(74, 222, 128, 0.3)',
    borderWidth: 1,
    borderRadius: 99,
    paddingVertical: 4,
    paddingHorizontal: 12
  },
  pillActiveText: {
    color: Theme.colors.success,
    fontSize: 10,
    fontWeight: '600'
  }
});
