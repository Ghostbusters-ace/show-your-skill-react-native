export type Offer = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  tags: string[];
  photoUrls: string[];
  status: 'pending' | 'approved';
  location?: { latitude: number; longitude: number }; //  GeoPoint à mapper
  createdAt?: any; // Timestamp sur Firestore, à mapper
};