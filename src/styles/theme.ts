export const Theme = {
  colors: {
    // Premium Obsidian & Gold Dark Theme
    bg: '#0F0F11',
    card: '#18181C',
    cardSelected: '#24242A',
    accent: '#D4AF37',       // Antique Gold
    accentLight: '#E8C560',  // Warm Champagne
    textPrimary: '#FAF9F6',  // Warm Alabaster
    textSecondary: '#A0A0A9',// Soft Muted Grey
    border: '#2C2C35',
    overlay: 'rgba(0, 0, 0, 0.7)',
    
    // Status colors
    success: '#4ADE80',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#60A5FA',

    // Category Color Coding (Muted & Balanced, not garish)
    categories: {
      hair: { bg: '#2D1E1F', text: '#F87171', border: '#4E2E31' },    // Soft rose/red
      color: { bg: '#2E241E', text: '#FB923C', border: '#543825' },   // Copper/orange
      nails: { bg: '#2D1E27', text: '#F472B6', border: '#4E2A3C' },   // Muted pink
      spa: { bg: '#1E2D2B', text: '#2DD4BF', border: '#254E48' },     // Muted sage teal
      makeup: { bg: '#251E2E', text: '#C084FC', border: '#3C2A4F' }   // Muted lavender
    }
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48
  },
  fonts: {
    sans: 'normal',
    sansBold: 'bold',
  },
  shadows: {
    premium: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 5
    }
  }
};
