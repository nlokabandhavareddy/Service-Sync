import React, { useEffect } from 'react';
import { View, StyleSheet, Text, Dimensions, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  withDelay
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

const { width } = Dimensions.get('window');

interface ToastProps {
  message: string;
  title?: string;
  type?: 'success' | 'info' | 'warning' | 'error';
  onDismiss: () => void;
}

export default function Toast({ message, title, type = 'info', onDismiss }: ToastProps) {
  const translateY = useSharedValue(-100);

  useEffect(() => {
    translateY.value = withSpring(Platform.OS === 'ios' ? 50 : 20, {
      damping: 15,
      stiffness: 100,
    });

    translateY.value = withDelay(
      3000,
      withTiming(-100, { duration: 300 }, () => {
        runOnJS(onDismiss)();
      })
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  let iconName = 'information-circle';
  let iconColor = theme.colors.primary;

  switch (type) {
    case 'success':
      iconName = 'checkmark-circle';
      iconColor = theme.colors.success;
      break;
    case 'warning':
      iconName = 'warning';
      iconColor = theme.colors.error; // Warning color if defined
      break;
    case 'error':
      iconName = 'alert-circle';
      iconColor = theme.colors.error;
      break;
  }

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <View style={[styles.iconContainer, { backgroundColor: `${iconColor}20` }]}>
        <Ionicons name={iconName as any} size={24} color={iconColor} />
      </View>
      <View style={styles.textContainer}>
        {title && <Text style={styles.title}>{title}</Text>}
        <Text style={styles.message}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    zIndex: 9999,
    ...theme.shadows.card,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 2,
  },
  message: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
});
