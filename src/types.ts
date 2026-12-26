export interface FamilyMember {
  id: string;
  name: string;
  createdAt?: any;
}

export interface Restaurant {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string | null;
  /** Set when the family wants to try the place. It stops mattering once there is a review. */
  status?: 'want' | null;

  /** Older records only. Read as the first photo. */
  imageUrl?: string | null;
  photos?: string[];

  createdAt?: any;
  updatedAt?: any;

  // Computed values
  averageRating?: number | null;
  reviewCount?: number;
  /** When someone last ate there, in milliseconds. 0 when nobody has. */
  lastVisit?: number;
  /** Who likes it most, ready to show. */
  fans?: string;
}

export interface Review {
  id: string;
  restaurantId: string;
  memberId: string;
  memberName: string;
  rating: number;
  feedback: string;
  /** The day of the meal. Older reviews only have createdAt. */
  visitedAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

export type PlaceFilter = "near" | "loved" | "recent" | "overdue" | "want";

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  /** GPS accuracy in metres, when known. */
  accuracy?: number;
}
