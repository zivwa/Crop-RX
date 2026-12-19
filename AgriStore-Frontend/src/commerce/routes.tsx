import AdminBrands from "./admin/AdminBrands";
import AdminDealSlides from "./admin/AdminDealSlides";
import { Navigate, Route } from "react-router-dom";
import RequireAuth from "./auth/RequireAuth";
import AdminLayout from "./layouts/AdminLayout";
import CommerceLayout from "./layouts/CommerceLayout";
import AdminCare from "./admin/AdminCare";
import AdminOffers from "./admin/AdminOffers";
import { AdminSectionProducts } from "./admin/AdminMerchandising";
import {
  AdminCategories,
  AdminCustomers,
  AdminInbox,
  AdminOrders,
  AdminOverview,
  AdminProducts,
  AdminSettings,
} from "./pages/AdminPages";
import { AuthForm } from "./pages/AuthPages";
import {
  AddressesPage,
  CheckoutPage,
  DashboardPage,
  OrderDetailPage,
  OrdersPage,
  ProfilePage,
} from "./pages/CommercePages";
import "./commerce-base.css";
import "./account.css";
import "./admin/admin.css";

export const customerRoutes = (
  <Route element={<CommerceLayout />}>
    <Route path="/login" element={<AuthForm mode="login" />} />
    <Route path="/register" element={<AuthForm mode="register" />} />
    <Route path="/forgot-password" element={<AuthForm mode="reset" />} />
    <Route element={<RequireAuth />}>
      <Route path="/account" element={<DashboardPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/addresses" element={<AddressesPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/my-orders" element={<OrdersPage />} />
      <Route path="/my-orders/:orderId" element={<OrderDetailPage />} />
      <Route path="/payment/:id" element={<OrderDetailPage payment />} />
      <Route
        path="/order-success/:id"
        element={<OrderDetailPage confirmation />}
      />
    </Route>
  </Route>
);

export const adminRoutes = (
  <>
    <Route element={<CommerceLayout />}>
      <Route path="/admin/login" element={<AuthForm mode="login" />} />
    </Route>
    <Route element={<RequireAuth admin />}>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminOverview />} />
        <Route
          path="products"
          element={<Navigate to="/admin/products/sections/store" replace />}
        />
        <Route
          path="products/sections/:section"
          element={<AdminSectionProducts />}
        />
        <Route path="inventory" element={<AdminProducts />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="brands" element={<AdminBrands />} />
        <Route path="crops" element={<AdminCare kind="crops" />} />
        <Route path="pests" element={<AdminCare kind="pests" />} />
        <Route path="offers" element={<AdminOffers />} />
        <Route path="home-banners" element={<AdminDealSlides key="banners" banners />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="shipping" element={<AdminOrders />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="contacts" element={<AdminInbox />} />
        <Route path="reports" element={<AdminOverview reports />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
    </Route>
  </>
);
