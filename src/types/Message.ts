export type Message = {
  id: string;
  from: string;
  text: string;
  createdAt?: any; // Firestore Timestamp
};
