import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  erroDeBaseEmUsoNoutraJanela,
  iniciarBancoDados,
  MENSAGEM_BASE_EM_USO,
} from '../database/database';
import { reservarBaseLocal, separadorFoiCedido } from '../database/webTabLock';
import { sincronizarTudoPendentes } from '../services/sincronizacaoSeguraService';
import WebContainer from './WebContainer';

let bancoPronto = false;
let inicializacaoBanco: Promise<void> | null = null;

function prepararBanco(): Promise<void> {
  if (bancoPronto) return Promise.resolve();
  if (!inicializacaoBanco) {
    inicializacaoBanco = (async () => {
      if (Platform.OS === 'web') {
        const disponivel = !separadorFoiCedido() && (await reservarBaseLocal());
        if (!disponivel) throw new Error(MENSAGEM_BASE_EM_USO);
      }

      await iniciarBancoDados();
      bancoPronto = true;
      void sincronizarTudoPendentes(3, 1200).catch(() => undefined);
    })().catch((erro: unknown) => {
      inicializacaoBanco = null;
      throw erro;
    });
  }
  return inicializacaoBanco;
}

export default function DatabaseGate({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(bancoPronto);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    prepararBanco()
      .then(() => {
        if (!cancelado) {
          setPronto(true);
          setErro(null);
        }
      })
      .catch((falha: unknown) => {
        if (!cancelado) {
          const mensagem = erroDeBaseEmUsoNoutraJanela(falha)
            ? MENSAGEM_BASE_EM_USO
            : falha instanceof Error
              ? falha.message
              : 'Não foi possível iniciar o banco de dados.';
          setErro(mensagem);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [tentativa]);

  function tentarNovamente() {
    if (Platform.OS === 'web') {
      window.location.reload();
      return;
    }
    setErro(null);
    setTentativa((valorAtual) => valorAtual + 1);
  }

  if (pronto) return children;

  return (
    <WebContainer>
      <View style={styles.container}>
        {erro ? (
          <>
            <Text style={styles.errorTitle}>Falha ao iniciar a base de dados</Text>
            <Text style={styles.errorMessage}>{erro}</Text>
            <Pressable style={styles.retryButton} onPress={tentarNovamente}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </Pressable>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" />
            <Text style={styles.loadingText}>A preparar a base de dados...</Text>
          </>
        )}
      </View>
    </WebContainer>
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
  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
