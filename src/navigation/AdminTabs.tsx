import React, { useEffect } from "react";
import DashboardScreen from "../screens/admin/DashboardScreen";
import { colors, fontWeights, radii, spacing } from '../theme';
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PedidosScreen from "../screens/admin/PedidosScreen";
import CaixaScreen from "../screens/admin/CaixaScreen";
import StockScreen from "../screens/admin/StockScreen";
import RelatoriosScreen from "../screens/admin/RelatoriosScreen";
import { terminarSessaoAdministrador } from "../services/adminAuthService";

export type AdminTabParamList = {
  Resumo: undefined;
  PedidosTab: undefined;
  CaixaTab: undefined;
  MateriaisTab: undefined;
  RelatoriosTab: undefined;
};

const Tab = createBottomTabNavigator<AdminTabParamList>();

function withAdminTabMotion<ScreenProps extends object>(
  Screen: React.ComponentType<ScreenProps>,
) {
  return function AdminTabMotionScreen(props: ScreenProps) {
    const isFocused = useIsFocused();
    const progress = useSharedValue(0);

    useEffect(() => {
      progress.value = withTiming(isFocused ? 1 : 0, {
        duration: isFocused ? 190 : 110,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      });
    }, [isFocused, progress]);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: progress.value,
      transform: [{ translateY: (1 - progress.value) * 5 }],
    }));

    return (
      <Animated.View style={[styles.adminScene, animatedStyle]}>
        <Screen {...props} />
      </Animated.View>
    );
  };
}

function AdminTabIcon({
  name,
  color,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
}) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, {
      duration: 160,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    });
  }, [focused, progress]);

  const iconStyle = useAnimatedStyle(() => ({
    opacity: 0.78 + progress.value * 0.22,
    transform: [{ scale: 0.93 + progress.value * 0.07 }],
  }));
  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: progress.value }],
  }));

  return (
    <View style={styles.tabIconContainer}>
      <Animated.View style={iconStyle}>
        <Ionicons name={name} size={24} color={color} />
      </Animated.View>
      <Animated.View style={[styles.tabIndicator, indicatorStyle]} />
    </View>
  );
}

const AnimatedDashboardScreen = withAdminTabMotion(DashboardScreen);
const AnimatedPedidosScreen = withAdminTabMotion(PedidosScreen);
const AnimatedCaixaScreen = withAdminTabMotion(CaixaScreen);
const AnimatedStockScreen = withAdminTabMotion(StockScreen);
const AnimatedRelatoriosScreen = withAdminTabMotion(RelatoriosScreen);

export default function AdminTabs() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = Platform.OS === "web" && width >= 768;

  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        headerShown: true,
        headerTitle: () => (
          <View style={styles.headerBrand}>
            <Image
              source={require("../../assets/ejc-print-logo.png")}
              style={styles.headerLogo}
              resizeMode="contain"
            />
            <Text style={styles.headerTitle}>EJC Print</Text>
          </View>
        ),
        headerStyle: {
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          shadowColor: "transparent",
          elevation: 0,
        },
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Terminar sessão"
            hitSlop={10}
            style={[styles.logoutBtn, isDesktop && styles.logoutBtnDesktop]}
            onPress={() => {
              void terminarSessaoAdministrador().finally(() =>
                navigation
                  .getParent()
                  ?.reset({ index: 0, routes: [{ name: "Acesso" }] }),
              );
            }}
          >
            {isDesktop && (
              <Text style={styles.logoutText}>Terminar sessão</Text>
            )}
            <Ionicons name="log-out-outline" size={22} color={colors.brand} />
          </Pressable>
        ),
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.text,
        tabBarStyle: [
          styles.tabBar,
          { height: 68 + insets.bottom, paddingBottom: 8 + insets.bottom },
          isDesktop && styles.tabBarDesktop,
        ],
        tabBarLabelStyle: { fontSize: 11, fontWeight: fontWeights.semibold },
        tabBarIcon: ({ color, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap;
          switch (route.name) {
            case "Resumo":
              iconName = focused ? "grid" : "grid-outline";
              break;
            case "PedidosTab":
              iconName = focused ? "file-tray-full" : "file-tray-full-outline";
              break;
            case "CaixaTab":
              iconName = focused ? "wallet" : "wallet-outline";
              break;
            case "MateriaisTab":
              iconName = focused ? "cube" : "cube-outline";
              break;
            case "RelatoriosTab":
              iconName = focused ? "bar-chart" : "bar-chart-outline";
              break;
            default:
              iconName = "ellipse-outline";
          }
          return <AdminTabIcon name={iconName} color={color} focused={focused} />;
        },
      })}
      initialRouteName="Resumo"
    >
      <Tab.Screen
        name="Resumo"
        component={AnimatedDashboardScreen}
        options={{ tabBarLabel: "Resumo" }}
      />
      <Tab.Screen
        name="PedidosTab"
        component={AnimatedPedidosScreen}
        options={{ tabBarLabel: "Pedidos" }}
      />
      <Tab.Screen
        name="CaixaTab"
        component={AnimatedCaixaScreen}
        options={{ tabBarLabel: "Caixa" }}
      />
      <Tab.Screen
        name="MateriaisTab"
        component={AnimatedStockScreen}
        options={{ tabBarLabel: "Materiais" }}
      />
      <Tab.Screen
        name="RelatoriosTab"
        component={AnimatedRelatoriosScreen}
        options={{ tabBarLabel: "Relatórios" }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  adminScene: { flex: 1 },
  tabIconContainer: {
    width: 32,
    height: 30,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.brand,
  },
  headerBrand: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  headerLogo: { width: 44, height: 28 },
  headerTitle: { color: colors.brand, fontWeight: fontWeights.bold, fontSize: 17 },
  logoutBtn: {
    marginRight: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
    gap: 6,
  },
  logoutBtnDesktop: {
    marginRight: spacing.xxxxl,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutText: {
    color: colors.brand,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  tabBar: {
    height: 68,
    paddingTop: 7,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabBarDesktop: {
    height: 62,
    paddingTop: 6,
    paddingBottom: 6,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
    marginHorizontal: "auto",
    borderRadius: radii.lg,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
