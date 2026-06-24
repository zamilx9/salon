import React, { useRef } from 'react';
import { Pressable, Text, StyleSheet, Animated, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { Theme } from '../styles/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      tension: 100,
      friction: 6
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 100,
      friction: 6
    }).start();
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          button: styles.secondaryButton,
          text: styles.secondaryText
        };
      case 'outline':
        return {
          button: styles.outlineButton,
          text: styles.outlineText
        };
      case 'danger':
        return {
          button: styles.dangerButton,
          text: styles.dangerText
        };
      case 'primary':
      default:
        return {
          button: styles.primaryButton,
          text: styles.primaryText
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          button: styles.smButton,
          text: styles.smText
        };
      case 'lg':
        return {
          button: styles.lgButton,
          text: styles.lgText
        };
      case 'md':
      default:
        return {
          button: styles.mdButton,
          text: styles.mdText
        };
    }
  };

  const variantStyle = getVariantStyles();
  const sizeStyle = getSizeStyles();

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        style={[
          styles.baseButton,
          variantStyle.button,
          sizeStyle.button,
          disabled && styles.disabledButton
        ]}
      >
        {loading ? (
          <ActivityIndicator color={variant === 'primary' ? '#000000' : Theme.colors.accent} size="small" />
        ) : (
          <Text style={[styles.baseText, variantStyle.text, sizeStyle.text, disabled && styles.disabledText, textStyle]}>
            {title}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  baseButton: {
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'transparent'
  },
  baseText: {
    fontFamily: Theme.fonts.sans,
    textAlign: 'center'
  },

  // Variants
  primaryButton: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  primaryText: {
    color: '#0F0F11',
    fontWeight: '700'
  },
  secondaryButton: {
    backgroundColor: Theme.colors.card,
    borderColor: Theme.colors.border
  },
  secondaryText: {
    color: Theme.colors.textPrimary,
    fontWeight: '600'
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderColor: Theme.colors.accent
  },
  outlineText: {
    color: Theme.colors.accent,
    fontWeight: '600'
  },
  dangerButton: {
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    borderColor: 'rgba(248, 113, 113, 0.4)'
  },
  dangerText: {
    color: Theme.colors.error,
    fontWeight: '600'
  },

  // Sizes
  smButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8
  },
  smText: {
    fontSize: 12
  },
  mdButton: {
    paddingVertical: 12,
    paddingHorizontal: 20
  },
  mdText: {
    fontSize: 14
  },
  lgButton: {
    paddingVertical: 16,
    paddingHorizontal: 28
  },
  lgText: {
    fontSize: 16
  },

  // Disabled states
  disabledButton: {
    backgroundColor: '#1E1E22',
    borderColor: '#2A2A30',
    opacity: 0.5
  },
  disabledText: {
    color: Theme.colors.textSecondary
  }
});
