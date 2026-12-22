import React from 'react';
import type { ComponentType } from 'react';
import { colors, fontWeights } from '../theme';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DatabaseGate from '../components/DatabaseGate';

import InicioScreen from '../screens/cliente/InicioScreen';
import ServicosScreen from '../screens/cliente/ServicosScreen';
import NovoPedidoScreen from '../screens/cliente/NovoPedidoScreen';
import MeusPedidosScreen from '../screens/cliente/MeusPedidosScreen';
import PagamentoClienteScreen from '../screens/cliente/PagamentoClienteScreen';
import AdminTabs from './AdminTabs';
import PedidosScreen from '../screens/admin/PedidosScreen';
import VendasScreen from '../screens/admin/VendasScreen';
import DespesasScreen from '../screens/admin/DespesasScreen';
import StockScreen from '../screens/admin/StockScreen';
import PagamentosPendentesScreen from '../screens/admin/PagamentosPendentesScreen';
import HistoricoAdminScreen from '../screens/admin/HistoricoAdminScreen';
import LoginAdministradorScreen from '../screens/admin/LoginAdministradorScreen';
import RecuperarPasswordScreen from '../screens/admin/RecuperarPasswordScreen';
import AcessoScreen from '../screens/AcessoScreen';

const Stack = createNativeStackNavigator();

function withDatabase(Screen: ComponentType<any>) {
  return function DatabaseScreen(props: any) {
    return (
      <DatabaseGate>
        <Screen {...props} />
      </DatabaseGate>
    );
  };
}

const NovoPedidoComBanco = withDatabase(NovoPedidoScreen);
const MeusPedidosComBanco = withDatabase(MeusPedidosScreen);
const PagamentoClienteComBanco = withDatabase(PagamentoClienteScreen);
const AdminTabsComBanco = withDatabase(AdminTabs);
const PedidosComBanco = withDatabase(PedidosScreen);
const VendasComBanco = withDatabase(VendasScreen);
const DespesasComBanco = withDatabase(DespesasScreen);
const StockComBanco = withDatabase(StockScreen);
const PagamentosPendentesComBanco = withDatabase(PagamentosPendentesScreen);
const HistoricoAdminComBanco = withDatabase(HistoricoAdminScreen);

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Acesso"
        screenOptions={{
          headerTintColor: colors.brand,
          headerTitleStyle: {
            fontWeight: fontWeights.bold,
          },
        }}
      >
        <Stack.Screen name="Acesso" component={AcessoScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="Inicio"
          component={InicioScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="Servicos"
          component={ServicosScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="NovoPedido"
          component={NovoPedidoComBanco}
          options={{ title: 'Novo Pedido' }}
        />

        <Stack.Screen
          name="MeusPedidos"
          component={MeusPedidosComBanco}
          options={{ title: 'Meus Pedidos', headerShown: false }}
        />

        <Stack.Screen
          name="LoginAdministrador"
          component={LoginAdministradorScreen}
          options={{ title: 'EJC Print', headerShown: false }}
        />
        <Stack.Screen name="RecuperarPassword" component={RecuperarPasswordScreen} options={{ title: 'EJC Print', headerShown: false }} />
        <Stack.Screen name="Dashboard" component={AdminTabsComBanco} options={{ headerShown: false, gestureEnabled: false }} />

        <Stack.Screen
          name="PedidosAdmin"
          component={PedidosComBanco}
          options={{ title: 'Gestão de Pedidos' }}
        />

        <Stack.Screen
          name="Vendas"
          component={VendasComBanco}
          options={{ title: 'Vendas e Pagamentos' }}
        />

        <Stack.Screen
          name="Despesas"
          component={DespesasComBanco}
          options={{ title: 'Despesas' }}
        />

        <Stack.Screen
          name="Stock"
          component={StockComBanco}
          options={{ title: 'Gestão de Stock' }}
        />
        <Stack.Screen name="PagamentoCliente" component={PagamentoClienteComBanco} options={{ title: 'Pagamento do pedido' }} />
        <Stack.Screen name="PagamentosPendentes" component={PagamentosPendentesComBanco} options={{ headerShown: false }} />
        <Stack.Screen name="HistoricoAdmin" component={HistoricoAdminComBanco} options={{ title: 'Histórico de alterações' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
