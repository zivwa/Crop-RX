export const asset = (name) => `/storefront-assets/${name}.webp`;
export const homeCategories = [
  {
    name: "Seeds",
    slug: "seeds",
    image: "/storefront-assets/seeds-category-hd.png",
    navIcon: asset("nav-seeds"),
    to: "/category/seeds",
  },
  {
    name: "Insecticides",
    slug: "insecticides",
    image: "/storefront-assets/insecticides-category-hd.png",
    navIcon: asset("nav-pesticides"),
    to: "/products?collection=Insecticides",
  },
  {
    name: "Fungicides",
    slug: "fungicides",
    image: "/storefront-assets/fungicides-category-hd.png",
    navIcon: asset("nav-fungicides"),
    to: "/category/fungicides",
  },
  {
    name: "Herbicides",
    slug: "herbicides",
    image: "/storefront-assets/herbicides-category-hd.png",
    navIcon: asset("nav-herbicides"),
    to: "/category/herbicides",
  },
  {
    name: "Growth Promoters",
    slug: "growth-promoters",
    image: "/storefront-assets/growth-promoters-category-hd.png",
    navIcon: asset("nav-organic-inputs"),
    to: "/products?collection=Growth%20Promoters",
  },
  {
    name: "Nutrition",
    slug: "nutrition",
    image: "/storefront-assets/nutrition-category-hd.png",
    navIcon: asset("nav-crop-nutrition"),
    to: "/category/crop-nutrition",
  },
  {
    name: "N.P.K",
    slug: "npk",
    image: "/storefront-assets/npk-category-hd.png",
    navIcon: asset("nav-fertilizers"),
    to: "/products?collection=N.P.K",
  },
];
export const money = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
