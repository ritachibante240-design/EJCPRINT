import React from 'react';
import { View, Text, Modal, StyleProp, ViewStyle } from 'react-native';
import AdminModalHeader from '../../../components/AdminModalHeader';
import ActionButton from '../../../components/ActionButton';
import TextInput from '../../../components/AppTextInput';
import { styles } from '../StockScreen.styles';
import { formatarCustoUnitario } from '../../../utils/stockFormat';
import { ItemStock } from '../../../services/stockService';

type Props = {
  visible: boolean;
  onClose: () => void;
  overlayStyle: StyleProp<ViewStyle>;
  contentStyle: StyleProp<ViewStyle>;
  item: ItemStock | null;
  quantidade: string;
  onQuantidade: (valor: string) => void;
  valor: string;
  onValor: (valor: string) => void;
  processando: boolean;
  onConfirmar: () => void;
};

/** Janela para registar a compra de um material (quantidade e valor pago). */
export default function CompraModal({ visible, onClose, overlayStyle, contentStyle, item, quantidade, onQuantidade, valor, onValor, processando, onConfirmar }: Props) {
  return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
          <View style={overlayStyle}>
            <View style={contentStyle}>
              <AdminModalHeader
                title="Comprar material"
                subtitle={item?.nome}
                onClose={onClose}
              />
              <Text style={styles.inputLabel}>Quantidade comprada</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" placeholder={`Quantidade em ${item?.unidade ?? 'unidades'}`} value={quantidade} onChangeText={onQuantidade} />
              <Text style={styles.inputLabel}>Quanto pagou?</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="Valor total em MT" value={valor} onChangeText={onValor} />
              {Number(quantidade.replace(',', '.')) > 0 && Number(valor.replace(',', '.')) > 0 && <View style={styles.calculationBox}><Text style={styles.calculationLabel}>Custo unitário desta compra</Text><Text style={styles.calculationValue}>{formatarCustoUnitario(Number(valor.replace(',', '.')) / Number(quantidade.replace(',', '.')), item?.unidade ?? 'unidades')}</Text></View>}
              <ActionButton title="Confirmar compra" loading={processando} onPress={onConfirmar} style={styles.confirmButton} />
            </View>
          </View>
        </Modal>
  );
}
