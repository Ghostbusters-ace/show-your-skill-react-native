export type Chat = {
  id: string;
  members: string[];
  offerId: string;    // ← clé de partition par offre
  lastMessage: string;
  updatedAt?: any;    // Timestamp
};
