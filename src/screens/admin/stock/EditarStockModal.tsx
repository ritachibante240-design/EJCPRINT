import React from 'react';
import { View, Text, Modal, StyleProp, ViewStyle } from 'react-native';
import AdminModalHeader from '../../../components/AdminModalHeader';
import ActionButton from '../../../components/ActionButton';
import TextInput from '../../../components/AppTextInput';
import { styles } from '../StockScreen.styles';
import { ItemStock } from '../../../services/stockService';

type Props = {
  visible: boolean;
  onClose: () => void;
  overlayStyle: StyleProp<ViewStyle>;
  contentStyle: StyleProp<ViewStyle>;
  item: ItemStock | null;
  quantidade: string;
  onQuantidade: (valor: string) => void;
  processando: boolean;
  onConfirmar: () => void;
};

/** Janela para corrigir a quantidade física de um material no inventário. */
export default function EditarStockModal({ visible, onClose, overlayStyle, contentStyle, item, quantidade, onQuantidade, processando, onConfirmar }: Props) {
  return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
          <View style={overlayStyle}><View style={contentStyle}>
            <AdminModalHeader
              title="Editar stock"
              subtitle={item?.nome}
              onClose={onClose}
            />
            <Text style={styles.inputLabel}>Quantidade física atual ({item?.unidade})</Text><TextInput style={styles.input} keyboardType={item?.unidade.trim().toLocaleLowerCase() === 'folhas' ? 'number-pad' : 'decimal-pad'} value={quantidade} onChangeText={onQuantidade} placeholder="Informe a quantidade contada" />
            <Text style={styles.initialCostHint}>Este ajuste regista a diferença do inventário. Não será classificado automaticamente como desperdício.</Text>
            <ActionButton title="Guardar stock atualizado" loading={processando} onPress={onConfirmar} style={styles.confirmButton} />
          </View></View>
        </Modal>
  );
}
