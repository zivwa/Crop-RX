import axios from "axios";
import type { Product } from "../types/catalog";
export const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    paise / 100,
  );
export function messageFor(error: unknown): string {
  if (axios.isAxiosError(error))
    return (
      error.response?.data?.message ??
      "Could not reach the store. Please try again."
    );
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
export type Profile = {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: string;
  enabled: boolean;
};
export type Address = {
  id: string;
  name: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
};
export type Cart = {
  items: { product: Product; quantity: number; lineTotalPaise: number }[];
  totalPaise: number;
};
export type Order = {
  id: string;
  customerId: string;
  items: {
    productId: string;
    name: string;
    sku: string;
    quantity: number;
    unitPricePaise: number;
    imageUrl?: string;
  }[];
  address: Address;
  totalPaise: number;
  subtotalPaise?: number;
  discountPaise?: number;
  couponCode?: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: string;
};
export type Category = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  sortOrder: number;
};
export type StoreSettings = {
  storeName: string;
  contactEmail: string;
  supportPhone: string;
};
export type Report = {
  orders: number;
  customers: number;
  products: number;
  collectedPaise: number;
  ordersByStatus: Record<string, number>;
};
export type GuestLine = { product: Product; quantity: number };
export function guestCart(): GuestLine[] {
  try {
    return JSON.parse(localStorage.getItem("agristore-guest-cart") ?? "[]");
  } catch {
    return [];
  }
}
export function setGuestCart(lines: GuestLine[]) {
  localStorage.setItem("agristore-guest-cart", JSON.stringify(lines));
  window.dispatchEvent(new Event("agristore:cart-updated"));
}
