import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../../theme';
import { styles } from '../StockScreen.styles';
import { formatarDinheiro } from '../../../utils/formatters';
import { showAppAlert } from '../../../components/AppAlert';
import { ItemStock } from '../../../services/stockService';

type Props = {
  item: ItemStock;
  onConfigEspiral: (item: ItemStock) => void;
  onConfigTinta: (item: ItemStock) => void;
  onEditarCusto: (item: ItemStock) => void;
  onComprar: (item: ItemStock) => void;
  onEditarStock: (item: ItemStock) => void;
  onSaida: (item: ItemStock) => void;
  onDesperdicio: (item: ItemStock) => void;
};

/** Cartão de um material no inventário, com as acções de compra, edição e mais opções. */
export default function MaterialCard({
  item,
  onConfigEspiral,
  onConfigTinta,
  onEditarCusto,
  onComprar,
  onEditarStock,
  onSaida,
  onDesperdicio,
}: Props) {
  const stockBaixo =
      item.quantidade <= item.stock_minimo;
    const nomeNormalizado = item.nome.trim().toLocaleLowerCase();
    const ehPapelA4 = ['papel a4', 'a4'].includes(nomeNormalizado);
    const ehTintaEpson = ['tinta epson l3252', 'tinta-epson l3252'].includes(nomeNormalizado);
    const unidadeCusto = ehPapelA4 ? 'folha' : ehTintaEpson ? 'frasco' : item.unidade;

    return (
      <View style={styles.materialCard}>
        <View style={styles.materialHeader}>
          <View style={styles.materialIcon}><MaterialCommunityIcons name="cube-outline" size={24} color={colors.brand} /></View>
          <View style={styles.materialInfo}><Text style={styles.materialName}>{item.nome}</Text><Text style={styles.materialCategory}>{item.categoria}</Text></View>
          {stockBaixo && <View style={styles.lowBadge}><Text style={styles.lowBadgeText}>Repor</Text></View>}
        </View>
        <View style={styles.stockArea}><Text style={[styles.stockNumber, stockBaixo && styles.lowQuantity]}>{item.quantidade.toLocaleString('pt-PT', { maximumFractionDigits: 6 })}</Text><Text style={styles.stockUnit}>{item.unidade}</Text></View>
        <Text style={styles.availableText}>disponíveis</Text>
        {item.categoria.trim().toLocaleLowerCase() === 'encadernação' &&
          item.nome.trim().toLocaleLowerCase().startsWith('espiral ') && (
          <>
            <Text style={styles.initialCostHint}>
              {typeof item.capacidade_minima_folhas === 'number' && typeof item.capacidade_maxima_folhas === 'number'
                ? `Capacidade confirmada: ${item.capacidade_minima_folhas}–${item.capacidade_maxima_folhas} folhas físicas por exemplar.`
                : 'Sem capacidade confirmada. Esta espiral não será oferecida para nenhum pedido.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.initialCostButton}
              onPress={() => onConfigEspiral(item)}
            >
              <MaterialCommunityIcons name="tune-variant" size={18} color={colors.brand} />
              <Text style={styles.initialCostText}>Configurar compatibilidade da espiral</Text>
            </Pressable>
          </>
        )}
        {ehTintaEpson && (
          <Text style={styles.initialCostHint}>
            Stock único em frascos. Consumo estimado: 1/4.500 por página a preto e branco ou 3/7.500 por página a cores, mais 10% de reserva.
          </Text>
        )}
        {ehTintaEpson && !['frasco', 'frascos'].includes(item.unidade.trim().toLocaleLowerCase()) && (
          <Pressable
            accessibilityRole="button"
            style={styles.initialCostButton}
            onPress={() => onConfigTinta(item)}
          >
            <MaterialCommunityIcons name="tune-variant" size={18} color={colors.brand} />
            <Text style={styles.initialCostText}>Configurar stock da tinta em frascos</Text>
          </Pressable>
        )}
        <View style={styles.divider} />
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Repor quando chegar a</Text><Text style={styles.detailValue}>{item.stock_minimo} {item.unidade}</Text></View>
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Custo médio por {unidadeCusto}</Text><Text style={styles.detailValue}>{item.custo_medio > 0 ? formatarDinheiro(item.custo_medio) : 'Ainda não definido'}</Text></View>
        {(ehPapelA4 || ehTintaEpson) && (
          <Text style={styles.initialCostHint}>
            {ehPapelA4
              ? 'Este valor é o custo de uma folha, não o custo total da impressão.'
              : 'Este valor é o custo de um frasco; o sistema estima o custo usado em cada impressão.'}
          </Text>
        )}
        <Pressable style={styles.initialCostButton} onPress={() => onEditarCusto(item)}>
          <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.brand} />
          <Text style={styles.initialCostText}>Editar custo por {unidadeCusto}</Text>
        </Pressable>
        <View style={styles.materialActions}>
          <Pressable
            style={styles.buyButton}
            onPress={() => onComprar(item)}
          >
            <MaterialCommunityIcons name="cart-outline" size={19} color={colors.surface} />
            <Text style={styles.buyButtonText}>Comprar</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.editStockButton}
            onPress={() => onEditarStock(item)}
          >
            <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.brand} />
            <Text style={styles.editStockText}>Editar stock</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mais opções para ${item.nome}`}
            style={styles.moreButton}
            onPress={() => {
              showAppAlert(item.nome, 'Escolha uma opção', [
                { text: 'Saída manual', onPress: () => onSaida(item) },
                { text: 'Registar desperdício', onPress: () => onDesperdicio(item) },
                { text: 'Cancelar', style: 'cancel' },
              ]);
            }}
          >
            <MaterialCommunityIcons name="dots-horizontal" size={20} color={colors.brand} />
          </Pressable>
        </View>
      </View>
    );
}
