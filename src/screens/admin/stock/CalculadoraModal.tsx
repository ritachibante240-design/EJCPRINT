import React from 'react';
import { View, Text, Modal, StyleProp, ViewStyle } from 'react-native';
import AdminModalHeader from '../../../components/AdminModalHeader';
import ActionButton from '../../../components/ActionButton';
import { styles } from '../StockScreen.styles';

type Props = {
  visible: boolean;
  onClose: () => void;
  overlayStyle: StyleProp<ViewStyle>;
  contentStyle: StyleProp<ViewStyle>;
  processando: boolean;
  onAplicar: () => void;
};

/** Janela com os valores de referência de custo de impressão e o botão para os aplicar. */
export default function CalculadoraModal({ visible, onClose, overlayStyle, contentStyle, processando, onAplicar }: Props) {
  return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
          <View style={overlayStyle}>
            <View style={contentStyle}>
              <AdminModalHeader
                title="Calculadora de custos"
                subtitle="Estimativa para próximas impressões"
                onClose={onClose}
              />
              <View style={styles.calculationBox}>
                <Text style={styles.calculationLabel}>Valores de referência</Text>
                <Text style={styles.calculatorDetail}>Papel A4: 0,70 MT por folha</Text>
                <Text style={styles.calculatorDetail}>Tinta preta: custo do frasco ÷ 4.500 páginas (referência: 200 MT)</Text>
                <Text style={styles.calculatorDetail}>Impressão a cores: 3 frascos ÷ 7.500 páginas (referência: 600 MT)</Text>
                <Text style={styles.calculatorDetail}>Reserva para desperdício e limpeza: 10%</Text>
              </View>
              <View style={styles.calculationBox}>
                <Text style={styles.calculationLabel}>Custo estimado por página simples, com reserva</Text>
                <Text style={styles.calculationValue}>Preto e branco: {((0.7 + 200 / 4500) * 1.1).toLocaleString('pt-PT', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} MT</Text>
                <Text style={styles.calculationValue}>A cores: {((0.7 + 600 / 7500) * 1.1).toLocaleString('pt-PT', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} MT</Text>
              </View>
              <Text style={styles.initialCostHint}>O servidor calcula o papel pelas folhas usadas e aplica o custo atual da tinta registado no stock. Aplicar os valores padrão repõe os custos de referência; as impressões anteriores mantêm os custos guardados.</Text>
              <ActionButton title="Aplicar custos para próximos pedidos" loading={processando} onPress={onAplicar} style={styles.confirmButton} />
            </View>
          </View>
        </Modal>
  );
}
