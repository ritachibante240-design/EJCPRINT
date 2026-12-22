import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { colors, fontWeights, radii, spacing } from '../theme';
import { abrirPoliticaPrivacidade } from '../utils/privacyPolicy';

type Props = {
  style?: StyleProp<ViewStyle>;
};

export default function PrivacyPolicyLink({ style }: Props) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Ler a Política de Privacidade da EJC Print"
      hitSlop={4}
      onPress={() => void abrirPoliticaPrivacidade()}
      style={({ pressed }) => [
        styles.link,
        style,
        pressed && styles.pressed,
      ]}
    >
      <MaterialCommunityIcons name="shield-check-outline" size={18} color={colors.brand} />
      <Text style={styles.linkText}>Política de privacidade</Text>
      <MaterialCommunityIcons name="open-in-new" size={16} color={colors.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  linkText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
    textDecorationLine: 'underline',
    flexShrink: 1,
  },
  pressed: { backgroundColor: colors.brandSoft },
});
