import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { AppAlertProvider } from './src/components/AppAlert';
import WebContainer from './src/components/WebContainer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  assumirBaseLocal,
  reservarBaseLocal,
  separadorFoiCedido,
} from './src/database/webTabLock';

export default function App() {
  const [appPronta, setAppPronta] = useState(false);
  const [erroArranque, setErroArranque] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [abertaNoutraJanela, setAbertaNoutraJanela] = useState(false);
  const [aAssumir, setAAssumir] = useState(false);
  // Letra dos títulos (Fraunces, licença SIL OFL). Se falhar a carregar, a app segue com a letra do sistema.
  const [fontesProntas, erroFontes] = useFonts({
    FrauncesSemiBold: require('./assets/fonts/Fraunces_600SemiBold.ttf'),
  });

  useEffect(() => {
    let cancelado = false;

    (async () => {
      // Na web, só um separador pode usar a base local de cada vez.
      if (Platform.OS === 'web') {
        const disponivel = !separadorFoiCedido() && (await reservarBaseLocal());
        if (!disponivel) {
          if (!cancelado) setAbertaNoutraJanela(true);
          return false;
        }
      }
      return true;
    })()
      .then((iniciada) => {
        if (!iniciada) return;
        if (!cancelado) {
          setAppPronta(true);
          setErroArranque(null);
        }
      })
      .catch((erro: unknown) => {
        console.error('Erro ao preparar a aplicação:', erro);
        if (!cancelado) {
          setErroArranque(
            erro instanceof Error
              ? erro.message
              : 'Não foi possível preparar a aplicação.'
          );
        }
      });

    return () => {
      cancelado = true;
    };
  }, [tentativa]);

  async function usarNestaJanela() {
    setAAssumir(true);
    setErroArranque(null);
    try {
      await assumirBaseLocal();
      setAbertaNoutraJanela(false);
      setAppPronta(true);
    } catch (erro) {
      setErroArranque(erro instanceof Error ? erro.message : 'Não foi possível usar esta janela.');
    } finally {
      setAAssumir(false);
    }
  }

  function tentarNovamente() {
    if (Platform.OS === 'web') {
      // Reinicia para voltar a tentar reservar a base local.
      window.location.reload();
      return;
    }
    setErroArranque(null);
    setTentativa((valorAtual) => valorAtual + 1);
  }

  if (abertaNoutraJanela && !appPronta) {
    return (
      <SafeAreaProvider>
      <WebContainer>
        <View style={styles.container}>
          <Text style={styles.errorTitle}>
            A EJC Print está aberta noutra janela
          </Text>
          <Text style={styles.errorMessage}>
            Para proteger os seus dados, a aplicação só pode estar ativa numa janela de cada vez.
            Pode continuar na outra janela ou usar esta.
          </Text>
          {erroArranque && <Text style={styles.errorMessage}>{erroArranque}</Text>}
          <Pressable
            style={[styles.retryButton, aAssumir && styles.retryButtonDisabled]}
            onPress={() => void usarNestaJanela()}
            disabled={aAssumir}
          >
            <Text style={styles.retryText}>
              {aAssumir ? 'A mudar para esta janela...' : 'Usar nesta janela'}
            </Text>
          </Pressable>
        </View>
      </WebContainer>
      </SafeAreaProvider>
    );
  }

  if (!appPronta || (!fontesProntas && !erroFontes)) {
    return (
      <SafeAreaProvider>
      <WebContainer>
        <View style={styles.container}>
          {erroArranque ? (
            <>
              <Text style={styles.errorTitle}>
                Falha ao preparar a aplicação
              </Text>
              <Text style={styles.errorMessage}>
                {erroArranque}
              </Text>
              <Pressable
                style={styles.retryButton}
                onPress={tentarNovamente}
              >
                <Text style={styles.retryText}>Tentar novamente</Text>
              </Pressable>
            </>
          ) : (
            <>
              <ActivityIndicator size="large" />
              <Text style={styles.loadingText}>
                A preparar a aplicação...
              </Text>
            </>
          )}
        </View>
      </WebContainer>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <WebContainer>
        <AppAlertProvider><AppNavigator /></AppAlertProvider>
      </WebContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F7FA',
    padding: 24,
  },
  loadingText: {
    color: '#627D98',
    marginTop: 12,
  },
  errorTitle: {
    color: '#102A43',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  errorMessage: {
    color: '#627D98',
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#102A43',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
  },
  retryButtonDisabled: {
    opacity: 0.6,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
