import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Separador aberto na barra inferior do cliente. */
export type AbaCliente = 'Inicio' | 'Servicos' | 'Pedidos';

const ABAS: { chave: AbaCliente; nome: string; icone: NomeIcone; rota: string }[] = [
  { chave: 'Inicio', nome: 'Início', icone: 'home-variant', rota: 'Acesso' },
  { chave: 'Servicos', nome: 'Serviços', icone: 'tag-outline', rota: 'Servicos' },
  { chave: 'Pedidos', nome: 'Pedidos', icone: 'receipt-text-outline', rota: 'MeusPedidos' },
];

type Props = {
  ativa: AbaCliente;
  isDesktop: boolean;
  navigation: any;
};

/**
 * Barra inferior partilhada pelos ecrãs do cliente (antes estava copiada em cada ecrã).
 * No computador flutua como uma barra arredondada centrada.
 */
export default function BarraCliente({ ativa, isDesktop, navigation }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.barra,
        { height: 74 + insets.bottom, paddingBottom: 8 + insets.bottom },
        isDesktop && styles.barraDesktop,
      ]}
    >
      {ABAS.map((aba) => {
        const selecionada = aba.chave === ativa;
        return (
          <Pressable
            key={aba.chave}
            accessibilityRole="button"
            accessibilityLabel={aba.nome}
            accessibilityState={{ selected: selecionada }}
            onPress={() => navigation.navigate(aba.rota)}
            style={({ hovered }: any) => [styles.aba, hovered && styles.abaHover]}
          >
            <View style={[styles.abaIcone, selecionada && styles.abaIconeAtivo]}>
              <MaterialCommunityIcons
                name={aba.icone}
                size={21}
                color={selecionada ? '#FFFFFF' : colors.subtle}
              />
            </View>
            <Text style={[styles.abaNome, selecionada && styles.abaNomeAtiva]}>{aba.nome}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const transicao =
  Platform.OS === 'web'
    ? ({ transitionProperty: 'background-color', transitionDuration: '180ms' } as any)
    : {};

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
  },
  barraDesktop: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 8px 20px rgba(15, 23, 42, 0.10)' } as any) : {}),
  },
  aba: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 2, ...transicao },
  abaHover: { ...(Platform.OS === 'web' ? ({ backgroundColor: 'rgba(15, 23, 42, 0.03)' } as any) : {}) },
  abaIcone: {
    width: 44,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    ...transicao,
  },
  abaIconeAtivo: { backgroundColor: colors.brand },
  abaNome: { color: colors.subtle, fontSize: 11, fontWeight: '600' },
  abaNomeAtiva: { color: colors.brand, fontWeight: '700' },
});
