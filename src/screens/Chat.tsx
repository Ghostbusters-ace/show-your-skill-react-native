import React from 'react';
import { View, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Image } from 'react-native';
import { ActivityIndicator, Button, Text, TextInput, Surface, useTheme, IconButton } from 'react-native-paper';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { ChatRepository } from '../repositories/ChatRepository';
import { Message } from '../types/Message';

type Props = NativeStackScreenProps<RootStackParamList, 'chat'>;

export default function Chat({ route, navigation }: Props) {
  const theme = useTheme();
  const myUid = auth().currentUser?.uid || '';
  const { otherUid, offerId
    , offerTitle, 
    offerCoverUrl 
} = route.params;

  const repo = React.useMemo(() => new ChatRepository(), []);
  const [chatId, setChatId] = React.useState<string>('');
  const [loading, setLoading] = React.useState(true);
  const [sending, setSending] = React.useState(false);
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState('');
  const [other, setOther] = React.useState<AppUser | null>(null);
  const [otherTyping, setOtherTyping] = React.useState(false);
  
  const listRef = React.useRef<FlatList<Message>>(null);
  const typingTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // 1) Charger l'autre utilisateur (nom/avatar)
  React.useEffect(() => {
    const unsub = firestore().collection('users').doc(otherUid).onSnapshot(s => {
      if (s.exists()) {
        const u = { uid: s.id, ...(s.data() as any) } as AppUser;
        setOther(u);
      } else {
        setOther({ uid: otherUid });
      }
    });
    return () => unsub();
  }, [otherUid]);

  // 2) Créer/assurer le chat + s'abonner aux messages
  React.useEffect(() => {
    if (!myUid || !otherUid || !offerId) return;
    let unsub: undefined | (() => void);

    (async () => {
      setLoading(true);
      const id = await repo.ensureChatExists(
        offerId,
        myUid,
        otherUid,
        { offerTitle, offerOwnerId: undefined, offerCoverUrl } // denorm optionnel
      );
      setChatId(id);

      unsub = repo.observeMessages(id, (msgs) => {
        setMessages(msgs);
        setLoading(false);
      });
    })();

    return () => { if (unsub) unsub(); };
  }, [myUid, otherUid, offerId, repo, offerTitle, offerCoverUrl]);

  // 3) Observer l'état "typing" de l'autre
  React.useEffect(() => {
    if (!chatId) return;
    const ref = firestore().collection('chats').doc(chatId).collection('typing').doc(otherUid);
    const unsub = ref.onSnapshot(snap => {
      setOtherTyping(!!snap.data()?.typing);
    });
    return () => unsub();
  }, [chatId, otherUid]);

  // 4) Marquer "je suis en train d'écrire" (debounce ~2s)
  const touchTyping = React.useCallback(async () => {
    if (!chatId || !myUid) return;
    const ref = firestore().collection('chats').doc(chatId).collection('typing').doc(myUid);
    await ref.set({ typing: true, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(async () => {
      await ref.set({ typing: false, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });
    }, 1500);
  }, [chatId, myUid]);

  // 5) Auto-scroll en bas quand de nouveaux messages arrivent
  React.useEffect(() => {
    if (!messages.length) return;
    const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length]);

  const onSend = async () => {
    const text = input.trim();
    if (!text || !chatId || !myUid) return;
    setSending(true);
    setInput('');
    try {
      await repo.sendMessage(chatId, myUid, text);
    } catch {
      // rollback simple
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  // --- UI header custom (facultatif si tu as déjà une CenterTitleBar globale) ---
  // Ici on montre l'offre et le destinataire sous la topbar globale (si besoin)
  const Header = () => (
    <View style={styles.header}>
      {offerCoverUrl ? (
        <Image source={{ uri: offerCoverUrl }} style={styles.headerCover} />
      ) : (
        <View style={[styles.headerCover, { backgroundColor: '#EEE' }]} />
      )}
      <View style={{ flex: 1 }}>
        <Text variant="titleMedium" numberOfLines={1} style={{ fontWeight: '700' }}>
          {offerTitle || 'Discussion'}
        </Text>
        <Text variant="bodySmall" numberOfLines={1} style={{ opacity: 0.8 }}>
          {other?.displayName || other?.email || 'Utilisateur'}
        </Text>
      </View>
      <IconButton icon="account" onPress={() => navigation.navigate('profile')} />
    </View>
  );

  const renderItem = ({ item }: { item: Message }) => {
    const mine = item.from === myUid;
    const ts = item.createdAt?.toDate?.() as Date | undefined;
    const timeStr = ts ? ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    return (
      <View style={[styles.row, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}>
        <Surface
          elevation={1}
          style={[
            styles.bubble,
            { backgroundColor: mine ? theme.colors.primaryContainer : theme.colors.surfaceVariant }
          ]}
        >
          <Text variant="bodyMedium" style={{ textAlign: mine ? 'right' : 'left' }}>
            {item.text}
          </Text>
          {!!timeStr && (
            <Text variant="labelSmall" style={{ marginTop: 4, opacity: 0.6, textAlign: mine ? 'right' : 'left' }}>
              {timeStr}
            </Text>
          )}
        </Surface>
      </View>
    );
  };

  if (!myUid) {
    return <View style={styles.center}><Text>Vous devez être connecté.</Text></View>;
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.select({ ios: 'padding', android: undefined })}
      keyboardVerticalOffset={Platform.select({ ios: 80, android: 0 })}
    >
      {/* Header local (si tu veux le garder au-dessus de la liste) */}
      <Header />

      {loading ? (
        <View style={styles.center}><ActivityIndicator /></View>
      ) : (
        <>
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8 }}
            renderItem={renderItem}
          />

          {/* Typing indicator */}
          {otherTyping && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
              <Text variant="labelSmall" style={{ opacity: 0.7 }}>
                {other?.displayName || 'L’autre'} est en train d’écrire…
              </Text>
            </View>
          )}

          {/* Input bar */}
          <View style={styles.inputBar}>
            <TextInput
              value={input}
              onChangeText={(t) => { setInput(t); touchTyping(); }}
              mode="outlined"
              placeholder="Écrire un message…"
              style={{ flex: 1 }}
              returnKeyType="send"
              onSubmitEditing={onSend}
            />
            <Button
              mode="contained"
              onPress={onSend}
              disabled={!input.trim() || sending}
              style={{ marginLeft: 8 }}
            >
              Envoyer
            </Button>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { width: '100%', marginVertical: 4, flexDirection: 'row' },
  bubble: { maxWidth: 280, padding: 10, borderRadius: 12 },
  inputBar: {
    flexDirection: 'row',
    padding: 8,
    paddingBottom: Platform.OS === 'ios' ? 16 : 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ddd',
    backgroundColor: 'white'
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8
  },
  headerCover: {
    width: 48, height: 48, borderRadius: 8, backgroundColor: '#DDD'
  }
});