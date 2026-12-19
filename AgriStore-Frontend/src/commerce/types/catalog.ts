export type Product = {
  details?: ProductDetails | null;
  id: string;
  sku: string;
  name: string;
  pricePaise: number;
  currency: string;
  active: boolean;
  categoryIds: string[];
  imageUrls: string[];
  description?: string;
  brand?: string;
  cropTags?: string[];
  slug?: string;
  mainSection?: string;
  subCategory?: string;
  technicalContent?: string;
  classification?: "Chemical" | "Organic" | "Bio" | "";
  toxicity?: "Green" | "Blue" | "Yellow" | "Red" | "";
  variants?: Variant[];
  benefits?: TextItem[];
  dosages?: Dosage[];
  sprayTimes?: TextItem[];
  precautions?: TextItem[];
  pestIds?: string[];
  featured?: boolean;
  /** Public order analytics, when the catalogue API provides them. */
  bestSellerRank?: number;
  unitsSold?: number;
  /** Optional merchandising season labels, e.g. Kharif or Rabi. */
  seasonTags?: string[];
  /** Admin curated recommendation collections. */
  offerSections?: string[];
};
export type Variant = {
  sku: string;
  packSize: string;
  mrpPaise: number;
  pricePaise: number;
};
export type TextItem = { heading: string; description: string };
export type Dosage = {
  cropCategory: string;
  majorTargetCrops: string;
  targetPests: string;
  dosagePerAcre: string;
  waterPerAcre: string;
};
export type CropStage = {
  id: string;
  name: string;
  imageUrl: string;
  days: number;
};
export type Crop = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  description: string;
  stages?: CropStage[] | null;
  displayIn?: "both" | "crop-kit" | "pest-control" | null;
};
export type Pest = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  description: string;
  symptoms: string;
  cropIds: string[];
  kind?: "pest" | "disease" | null;
};
export type Category = { id: string; slug: string; name: string; icon: string };
export type ProductPage = { items: Product[]; nextCursor: string | null };

export type ProductDetails = {
  imageFolder?: string;
  cropStageId?: string;
  tagline?: string;
  howItWorks?: string;
  application?: string;
  dosageGuidance?: string;
  dosageTable?: { cells: string[] }[];
  cropSuitability?: string;
  videoUrl?: string;
  labelUrl?: string;
  passport?: TextItem[];
  faqs?: TextItem[];
};
