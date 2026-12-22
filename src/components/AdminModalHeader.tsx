import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontWeights, radii, spacing } from '../theme';

type Props = {
  title: string;
  subtitle?: string;
  onClose: () => void;
};

export default function AdminModalHeader({ title, subtitle, onClose }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar"
        hitSlop={6}
        style={({ pressed }) => [
          styles.closeButton,
          pressed && styles.closeButtonPressed,
        ]}
        onPress={onClose}
      >
        <Ionicons name="close" size={21} color={colors.brand} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heading: { flex: 1, minWidth: 0, paddingRight: spacing.sm },
  title: {
    color: colors.brand,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: fontWeights.bold,
    marginBottom: spacing.xs,
  },
  subtitle: { color: colors.text, fontSize: 13, lineHeight: 18 },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonPressed: { opacity: 0.72 },
});
