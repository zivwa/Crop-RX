import axios from "axios";
import { api } from "../services/api";
import type { Cart, Address, AddressInput } from "./types";
type StoreCart = { items: { product: { id: string; name: string; pricePaise: number; active: boolean; imageUrls: string[] }; quantity: number; lineTotalPaise: number }[]; totalPaise: number };
function adapt(data: StoreCart): Cart { return { items: data.items.map(i => ({ productId:i.product.id,quantity:i.quantity,name:i.product.name,unitPricePaise:i.product.pricePaise,lineTotalPaise:i.lineTotalPaise,active:i.product.active,imageUrl:i.product.imageUrls[0]||null })),itemsSubtotalPaise:data.totalPaise,currency:"INR" }; }
export const customerApi = {
  cart: async (signal?: AbortSignal) =>
    adapt((await api.get<StoreCart>("/cart", { signal })).data),
  add: async (productId: string, quantity = 1) => {
    const [id, variantSku] = productId.split("::", 2);
    const { data } = await api.post<StoreCart>("/cart/items", { productId: id, variantSku, quantity });
    window.dispatchEvent(new Event("agristore:cart-updated"));
    return adapt(data);
  },
  quantity: async (productId: string, quantity: number) =>
    adapt((await api.put<StoreCart>("/cart/items", { productId, quantity })).data),
  remove: async (productId: string) =>
    adapt((await api.put<StoreCart>("/cart/items", { productId, quantity:0 })).data),
  addresses: async (signal?: AbortSignal) =>
    (await api.get<Address[]>("/addresses", { signal })).data,
  saveAddress: async (input: AddressInput, id?: string) =>
    id
      ? (
          await api.patch<Address>(
            `/addresses/${encodeURIComponent(id)}`,
            input,
          )
        ).data
      : (await api.post<Address>("/addresses", input)).data,
  deleteAddress: async (id: string) => {
    await api.delete(`/addresses/${encodeURIComponent(id)}`);
  },
};
export function customerError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401)
      return "Your session has expired. Please log in again.";
    if (error.response?.status === 403)
      return "You do not have access to this action.";
    if (error.code === "ECONNABORTED")
      return "The request timed out. Refresh to check the latest saved data before trying again.";
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
    if (!error.response)
      return "Unable to connect. Check your connection and try again.";
  }
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
export function validationErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {};
  const fields = error.response?.data?.fields;
  if (!fields || typeof fields !== "object") return {};
  return Object.fromEntries(
    Object.entries(fields).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}
