import firestore from '@react-native-firebase/firestore';
import { Message } from '../types/Message';

export class ChatRepository {
  private chats = firestore().collection('chats');

  private sort2(a: string, b: string) {
    return a <= b ? [a, b] : [b, a];
  }

  computeChatId(offerId: string, me: string, other: string): string {
    const [a, b] = this.sort2(me, other);
    return `${offerId}__${a}_${b}`;
  }

  async ensureChatExists(
    offerId: string,
    me: string,
    other: string,
    denorm?: { offerTitle?: string; offerOwnerId?: string; offerCoverUrl?: string }
  ): Promise<string> {
    const chatId = this.computeChatId(offerId, me, other);
    const ref = this.chats.doc(chatId);
    const snap = await ref.get();
    if (!snap.exists) {
      await ref.set({
        members: [me, other],
        offerId,
        lastMessage: '',
        updatedAt: firestore.FieldValue.serverTimestamp(),
        ...(denorm?.offerTitle ? { offerTitle: denorm.offerTitle } : {}),
        ...(denorm?.offerOwnerId ? { offerOwnerId: denorm.offerOwnerId } : {}),
        ...(denorm?.offerCoverUrl ? { offerCoverUrl: denorm.offerCoverUrl } : {}),
      });
    }
    return chatId;
  }

  observeMessages(chatId: string, onChange: (msgs: Message[]) => void): () => void {
    return this.chats
      .doc(chatId)
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .onSnapshot(qs => {
        const list = qs.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Message[];
        onChange(list);
      });
  }

  async sendMessage(chatId: string, from: string, text: string): Promise<void> {
    const ref = this.chats.doc(chatId);
    await ref.collection('messages').add({
      from,
      text,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({
      lastMessage: text,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  }
}