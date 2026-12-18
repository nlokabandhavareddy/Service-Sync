import React from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import { theme } from '../theme';

const { width } = Dimensions.get('window');

export default function Footer() {
  const isLarge = width > 768;
  
  return (
    <View style={styles.footerContainer}>
      <View style={[styles.footerContent, isLarge && styles.footerContentWeb]}>
        <Text style={styles.footerBrand}>SERVICESYNC</Text>
        <Text style={styles.footerLink}>ABOUT US</Text>
        <Text style={styles.footerLink}>CONTACT US</Text>
        <Text style={styles.footerLink}>CAREERS</Text>
        <Text style={styles.footerLink}>LINKS</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footerContainer: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingVertical: 25,
    paddingHorizontal: 20,
    width: '100%',
  },
  footerContent: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 15,
  },
  footerContentWeb: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  footerBrand: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    letterSpacing: 1,
  },
  footerLink: {
    fontSize: 14,
    color: theme.colors.textMuted,
    fontWeight: '600',
  }
});
