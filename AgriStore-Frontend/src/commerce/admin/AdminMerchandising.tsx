import type { Brand } from "./AdminBrands";
import { kitStagesFor } from "../../lib/crop-stages";
import { PlacementFields } from "../../components/PlacementFields";
import {
  completePlacement,
  emptyPlacement,
  matchesPlacement,
  pestsFor,
  placementOf,
  sections,
  subcategories,
  usesCrop,
  type Placement,
} from "../../lib/placement";
import { verifyImage } from "../services/images";
import { ResilientImage } from "../../components/ResilientImage";
import { useMemo, useState, type ClipboardEvent, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { resolveMediaUrl } from "../services/api";
import { money, messageFor } from "../services/commerce";
import { Feedback, Pending, useResource } from "../pages/CommercePages";
import type {
  Product,
  Crop,
  Pest,
  Variant,
  TextItem,
  ProductDetails,
  Category,
} from "../types/catalog";
import "../pages/merchandising.css";
import "./merchandising-admin.css";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
function matchesCollection(product: Product, collection: string) {
  return !collection || Boolean(product.offerSections?.includes(collection));
}
const emptyVariant = (): Variant => ({
  sku: "",
  packSize: "",
  mrpPaise: 0,
  pricePaise: 0,
});
const emptyText = (): TextItem => ({ heading: "", description: "" });
export function blankProduct(section: string): Product {
  return {
    id: "",
    sku: "",
    name: "",
    description: "",
    brand: "",
    pricePaise: 0,
    currency: "INR",
    active: true,
    categoryIds: [],
    imageUrls: [],
    slug: "",
    mainSection: section,
    subCategory: "",
    technicalContent: "",
    classification: "",
    toxicity: "",
    variants: [emptyVariant()],
    benefits: [],
    dosages: [],
    sprayTimes: [],
    precautions: [],
    cropTags: [],
    pestIds: [],
    featured: false,
  };
}
export function ProductEditor({
  initial,
  onClose,
  onSaved,
  crops,
  pests,
  categories,
}: {
  initial: Product;
  onClose: () => void;
  onSaved: () => void;
  crops: Crop[];
  pests: Pest[];
  categories?: Pick<Category, "id" | "name">[];
}) {
  const [p, setP] = useState<Product>({
    ...initial,
    variants: initial.variants?.length
      ? initial.variants
      : initial.id
        ? [
            {
              sku: initial.sku,
              packSize: "Standard pack",
              mrpPaise: initial.pricePaise,
              pricePaise: initial.pricePaise,
            },
          ]
        : [emptyVariant()],
    benefits: initial.benefits || [],
    dosages: initial.dosages || [],
    sprayTimes: initial.sprayTimes || [],
    precautions: initial.precautions || [],
    cropTags: initial.cropTags || [],
    pestIds: initial.pestIds || [],
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const set = <K extends keyof Product>(key: K, value: Product[K]) =>
    setP((old) => ({ ...old, [key]: value }));
  const brands = useResource<Brand[]>("/brands");
  const details = p.details ?? {};
  const placement = placementOf(p);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState("");
  const [uploadingImage, setUploadingImage] = useState("");
  const imageFolder = details.imageFolder ?? "";
  const kitCrop = crops.find((crop) => crop.slug === placement.crop);
  const kitStages = kitCrop ? kitStagesFor(kitCrop) : [];
  const kitPests = pestsFor(placement.crop, pests);
  const uploadedNewImages = p.imageUrls.some((url) => !initial.imageUrls.includes(url));
  function changePlacement(next: Placement) {
    if (uploadedNewImages) {
      setError(
        "Remove images uploaded in this edit before changing where the product belongs.",
      );
      return;
    }
    setError("");
    setP((old) => ({
      ...old,
      mainSection: next.section,
      details: next.section !== placement.section || next.crop !== placement.crop
        ? { ...old.details, cropStageId: "" }
        : old.details,
      subCategory: next.type,
      categoryIds: old.mainSection === next.section ? old.categoryIds : [],
      cropTags: usesCrop(next.section)
        ? next.crop
          ? [next.crop]
          : []
        : usesCrop(placement.section)
          ? []
          : old.cropTags,
      pestIds: next.pest ? [next.pest] : [],
    }));
  }
  function setDetail<K extends keyof ProductDetails>(
    key: K,
    value: ProductDetails[K],
  ) {
    setP((old) => ({ ...old, details: { ...old.details, [key]: value } }));
  }
  function detailText(
    key:
      | "tagline"
      | "howItWorks"
      | "application"
      | "dosageGuidance",
    label: string,
  ) {
    return (
      <label className="merch-wide">
        {label}
        {key === "tagline" ? (
          <input
            maxLength={4000}
            value={details[key] ?? ""}
            onChange={(e) => setDetail(key, e.target.value)}
          />
        ) : (
          <textarea
            rows={3}
            maxLength={4000}
            value={details[key] ?? ""}
            onChange={(e) => setDetail(key, e.target.value)}
          />
        )}
      </label>
    );
  }
  function detailRows(
    key: "passport" | "faqs",
    title: string,
    heading: string,
    description: string,
  ) {
    const rows = details[key] ?? [];
    return (
      <fieldset className="merch-repeat">
        <legend>{title}</legend>
        {rows.map((row, i) => (
          <div className="merch-detail-row" key={i}>
            <label>
              {heading}
              <input
                required
                maxLength={200}
                value={row.heading}
                onChange={(e) => {
                  const value = e.target.value;
                  setDetail(
                    key,
                    rows.map((item, j) =>
                      j === i ? { ...item, heading: value } : item,
                    ),
                  );
                }}
              />
            </label>
            <label>
              {description}
              <textarea
                required
                rows={2}
                maxLength={4000}
                value={row.description}
                onChange={(e) => {
                  const value = e.target.value;
                  setDetail(
                    key,
                    rows.map((item, j) =>
                      j === i ? { ...item, description: value } : item,
                    ),
                  );
                }}
              />
            </label>
            <button
              type="button"
              className="merch-add-row"
              onClick={() =>
                setDetail(
                  key,
                  rows.filter((_, j) => j !== i),
                )
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="merch-add-row"
          disabled={rows.length >= 30}
          onClick={() => setDetail(key, [...rows, emptyText()])}
        >
          <Plus size={16} />{" "}
          {key === "passport" ? "Add passport field" : "Add FAQ"}
        </button>
      </fieldset>
    );
  }
  function editRow<T>(
    key: "variants" | "benefits",
    index: number,
    patch: Partial<T>,
  ) {
    setP((old) => ({
      ...old,
      [key]: (old[key] as T[]).map((row, i) =>
        i === index ? { ...row, ...patch } : row,
      ),
    }));
  }
  function append<T>(
    key: "variants" | "benefits",
    value: T,
  ) {
    setP((old) => ({ ...old, [key]: [...(old[key] as T[]), value] }));
  }
  function remove(
    key: "variants" | "benefits",
    index: number,
  ) {
    setP((old) => ({
      ...old,
      [key]: (old[key] || []).filter((_, i) => i !== index),
    }));
  }
  function queueImages(files: File[]) {
    if (!files.length || busy) return;
    setImageError("");
    if (p.imageUrls.length + pendingImages.length + files.length > 12) {
      setImageError("Maximum 12 images per product.");
      return;
    }
    const invalid = files.find((file) => !file.size);
    if (invalid) {
      setImageError(`${invalid.name} must be a nonempty image.`);
      return;
    }
    setPendingImages((current) => [...current, ...files]);
  }
  async function uploadImage(file: File) {
    const data = new FormData();
    data.append("file", file);
    const response = await api.post<unknown>("/admin/media", data, {
      timeout: 0,
      params: {
        section: placement.section,
        type: placement.type,
        crop: placement.crop,
        pest: placement.pest,
        product: imageFolder.trim(),
        stage: details.cropStageId,
      },
    });
    const result = response.data;
    const body =
      result && typeof result === "object"
        ? (result as Record<string, unknown>)
        : {};
    const nested =
      body.data && typeof body.data === "object"
        ? (body.data as Record<string, unknown>)
        : {};
    const uploadedUrl = [
      body.url,
      body.imageUrl,
      body.path,
      nested.url,
      nested.imageUrl,
      nested.path,
      result,
    ]
      .find(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0,
      )
      ?.trim();
    if (!uploadedUrl)
      throw new Error(
        "The image uploaded, but the server did not return a usable image URL. Please retry or contact support.",
      );
    await verifyImage(uploadedUrl, file.name);
    return uploadedUrl;
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const section = placement.section;
    if (!completePlacement(placement, pests)) {
      setError("Complete the section, crop or pest selections before saving.");
      return;
    }
    if (placement.section === "kits" && !kitStages.some((stage) => stage.id === details.cropStageId)) {
      setError("Choose a growth stage for this crop.");
      return;
    }
    if (pendingImages.length && !imageFolder.trim()) {
      setImageError("Enter the product folder name before uploading images.");
      return;
    }
    const variants = p.variants || [];
    if (
      !variants.length ||
      variants.some(
        (v) =>
          !v.packSize.trim() ||
          !v.sku.trim() ||
          v.pricePaise <= 0 ||
          v.mrpPaise < v.pricePaise,
      )
    ) {
      setError(
        "Complete each variant with pack size, SKU, MRP, and price.",
      );
      return;
    }
    const categoryIds =
      section === "categories"
        ? [placement.type]
        : section === "store" && p.categoryIds.length
          ? p.categoryIds
          : [sections[section]?.categoryId || "products"];
    const payload = {
      ...p,
      mainSection: section,
      subCategory: placement.type,
      details: Object.fromEntries(
        Object.entries(details).map(([key, value]) => [
          key,
          typeof value === "string" ? value.trim() : value,
        ]),
      ),
      categoryIds,
      slug: p.slug || slugify(p.name),
      variants,
      pricePaise: Math.min(...variants.map((v) => v.pricePaise)),
      sku: variants[0].sku,
    };
    setBusy(true);
    setImageError("");
    try {
      const imageUrls = [...p.imageUrls];
      if (pendingImages.length) {
        await api.post("/admin/products/validate", payload, { params: { files: pendingImages.length } });
      }
      for (const file of pendingImages) {
        setUploadingImage(file.name);
        try {
          const url = await uploadImage(file);
          imageUrls.push(url);
          setP((current) => ({ ...current, imageUrls: [...current.imageUrls, url] }));
          setPendingImages((current) => current.filter((pending) => pending !== file));
        } catch (failure) {
          setImageError(`Could not upload ${file.name}. ${messageFor(failure)}`);
          return;
        } finally {
          setUploadingImage("");
        }
      }
      const product = { ...payload, imageUrls };
      if (p.id) await api.put(`/admin/products/${p.id}`, product);
      else await api.post("/admin/products", product);
      onSaved();
    } catch (e) {
      setError("Product save did not complete. Keep the form open and retry. " + messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  const textGroup = (
    key: "benefits",
    title: string,
  ) => (
    <fieldset className="merch-repeat">
      <legend>{title}</legend>
      {(p[key] || []).map((row, i) => (
        <div className="merch-repeat-row" key={i}>
          <input
            placeholder="Heading"
            aria-label={title + " heading"}
            value={row.heading}
            onChange={(e) =>
              editRow<TextItem>(key, i, { heading: e.target.value })
            }
          />
          <input
            placeholder="Description"
            aria-label={title + " description"}
            value={row.description}
            onChange={(e) =>
              editRow<TextItem>(key, i, { description: e.target.value })
            }
          />
          <button
            type="button"
            onClick={() => remove(key, i)}
            aria-label="Remove row"
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="merch-add-row"
        onClick={() => append(key, emptyText())}
      >
        <Plus size={16} /> Add item
      </button>
    </fieldset>
  );
  return (
    <form className="merch-editor" onSubmit={save}>
      <div className="merch-editor-head">
        <h2>{p.id ? "Edit product" : "Add product"}</h2>
        <button type="button" onClick={onClose} disabled={busy}>
          Close
        </button>
      </div>
      <Feedback error={error} />
      <div
        className="merch-editor-scroll"
        role="region"
        tabIndex={0}
        aria-label="Product fields"
      >
        <fieldset className="merch-repeat placement-panel">
          <legend>Where this product belongs</legend>
          <PlacementFields
            value={placement}
            onChange={changePlacement}
            crops={crops}
            pests={pests}
          />
          {placement.section === "kits" && (
            <div className="merch-form-grid">
            <label>
              Growth stage
              <select
                required
                disabled={!kitCrop || busy || uploadedNewImages}
                value={details.cropStageId ?? ""}
                onChange={(event) => setDetail("cropStageId", event.target.value)}
              >
                <option value="">{kitCrop ? "Choose a growth stage" : "Choose a crop first"}</option>
                {kitStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
              </select>
              {kitCrop && !kitStages.length && <small>Add a stage for this crop in Manage Crops.</small>}
            </label>
            <label>
              Pest or disease (optional)
              <select
                disabled={!kitCrop || busy}
                value={p.pestIds?.[0] ?? ""}
                onChange={(event) => set("pestIds", event.target.value ? [event.target.value] : [])}
              >
                <option value="">Any pest or disease</option>
                {kitPests.map((issue) => <option key={issue.id} value={issue.slug}>{issue.name}</option>)}
              </select>
            </label>
            </div>
          )}
          {placement.section === "store" && categories && (
            <label>
              Catalogue category
              <select
                value={p.categoryIds[0] ?? ""}
                onChange={(e) =>
                  set("categoryIds", e.target.value ? [e.target.value] : [])
                }
              >
                <option value="">Store</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
        <h3>Product summary</h3>
        <div className="merch-form-grid">
          <label>
            Product name
            <input
              required
              maxLength={200}
              value={p.name}
              onChange={(e) =>
                setP((old) => ({
                  ...old,
                  name: e.target.value,
                  slug: old.id ? old.slug : slugify(e.target.value),
                }))
              }
            />
          </label>
          {detailText("tagline", "Short product tagline")}
          <label>
            Brand
            <input
              maxLength={120}
              list="product-brand-options"
              value={p.brand || ""}
              onChange={(e) => set("brand", e.target.value)}
            />
            <datalist id="product-brand-options">
              {brands.data?.map(({ name }) => <option key={name} value={name} />)}
            </datalist>
          </label>
        </div>
        <fieldset className="merch-repeat">
          <legend>Product images</legend>
          <label className="merch-upload">
            Product folder name
            <input
              value={imageFolder}
              maxLength={80}
              disabled={busy || uploadedNewImages}
              onChange={(event) => setDetail("imageFolder", event.target.value)}
              placeholder="e.g. fungicides123"
            />
          </label>

          <label className="merch-upload">
            Upload PNG, JPEG or WebP
            <input
              type="file"
              disabled={busy}
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              multiple
              onChange={(e) => {
                queueImages(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </label>
          <Feedback error={imageError} />
          {uploadingImage && <p role="status">Uploading {uploadingImage}…</p>}
          {pendingImages.length > 0 && (
            <>
              <p role="status">Selected images upload when you save the product.</p>
              <ul>
                {pendingImages.map((file, index) => (
                  <li key={index}>
                    {file.name}{" "}
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Remove ${file.name}`}
                      onClick={() => setPendingImages((current) => current.filter((_, i) => i !== index))}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="merch-image-list">
            {p.imageUrls.map((url, i) => (
              <div key={url + i}>
                <ResilientImage
                  src={resolveMediaUrl(url)}
                  alt={`Product image ${i + 1}`}
                />
                <div>
                  <button
                    type="button"
                    disabled={busy || i === 0}
                    onClick={() => {
                      const copy = [...p.imageUrls];
                      [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                      set("imageUrls", copy);
                    }}
                    aria-label="Move image up"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={busy || i === p.imageUrls.length - 1}
                    onClick={() => {
                      const copy = [...p.imageUrls];
                      [copy[i + 1], copy[i]] = [copy[i], copy[i + 1]];
                      set("imageUrls", copy);
                    }}
                    aria-label="Move image down"
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "imageUrls",
                        p.imageUrls.filter((_, j) => j !== i),
                      )
                    }
                    disabled={busy}
                    aria-label="Remove image"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset className="merch-repeat">
          <legend>Pack sizes and prices</legend>
          {(p.variants || []).map((v, i) => (
            <div className="merch-variant-row" key={i}>
              <input
                required
                placeholder="Pack size, e.g. 1 Kg"
                aria-label="Pack size"
                value={v.packSize}
                onChange={(e) =>
                  editRow<Variant>("variants", i, { packSize: e.target.value })
                }
              />
              <input
                required
                placeholder="SKU"
                aria-label="Variant SKU"
                value={v.sku}
                onChange={(e) =>
                  editRow<Variant>("variants", i, { sku: e.target.value })
                }
              />
              <label>
                MRP ₹
                <input
                  required
                  type="number"
                  min="0.01"
                  step=".01"
                  value={v.mrpPaise / 100 || ""}
                  onChange={(e) =>
                    editRow<Variant>("variants", i, {
                      mrpPaise: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </label>
              <label>
                Sale ₹
                <input
                  required
                  type="number"
                  min="0.01"
                  step=".01"
                  value={v.pricePaise / 100 || ""}
                  onChange={(e) =>
                    editRow<Variant>("variants", i, {
                      pricePaise: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </label>
              <button
                type="button"
                onClick={() => remove("variants", i)}
                aria-label="Remove variant"
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="merch-add-row"
            onClick={() => append("variants", emptyVariant())}
          >
            <Plus size={16} /> Add pack size
          </button>
        </fieldset>
        <h3>Product Description</h3>
        <div className="merch-form-grid">
          {" "}
          <label className="merch-wide">
            Overview description
            <textarea
              rows={5}
              maxLength={12000}
              value={p.description || ""}
              onChange={(e) => set("description", e.target.value)}
            />
          </label>
          {detailText("howItWorks", "How It Works")}
        </div>
        {textGroup("benefits", "Key Highlights")}
        <h3>How to Use</h3>
        <UseTable rows={details.dosageTable ?? []} change={rows => setDetail("dosageTable", rows)} />
        <div className="merch-form-grid">
          {detailText("application", "Application instructions")}
          {detailText("dosageGuidance", "Dosage guidance")}
          <label>
            Official product label (HTTPS URL)
            <input
              type="url"
              maxLength={2048}
              value={details.labelUrl ?? ""}
              onChange={(e) => setDetail("labelUrl", e.target.value)}
            />
          </label>
        </div>
        <h3>Specifications</h3>
        <div className="merch-form-grid">
          <label>
            Technical content
            <input
              value={p.technicalContent || ""}
              onChange={(e) => set("technicalContent", e.target.value)}
            />
          </label>
          <label>
            Classification
            <select
              value={p.classification || ""}
              onChange={(e) =>
                set(
                  "classification",
                  e.target.value as Product["classification"],
                )
              }
            >
              <option value="">Not specified</option>
              {["Chemical", "Organic", "Bio"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Toxicity
            <select
              value={p.toxicity || ""}
              onChange={(e) =>
                set("toxicity", e.target.value as Product["toxicity"])
              }
            >
              <option value="">Not specified</option>
              {["Green", "Blue", "Yellow", "Red"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

        </div>
        {detailRows(
          "passport",
          "Manufacturer and batch details",
          "Field name",
          "Value",
        )}
        {detailRows("faqs", "FAQs", "Question", "Answer")}
        <div className="merch-form-grid">
          {!usesCrop(placement.section) && (
            <label>
              Approved crops for catalogue filtering
              <select
                multiple
                value={p.cropTags || []}
                onChange={(e) =>
                  set(
                    "cropTags",
                    Array.from(e.target.selectedOptions, (o) => o.value),
                  )
                }
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
                {p.cropTags
                  ?.filter((tag) => !crops.some((c) => c.slug === tag))
                  .map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </div>
      </div>
      <div className="merch-editor-footer">
        <label>
          <input
            type="checkbox"
            checked={p.active}
            onChange={(e) => set("active", e.target.checked)}
          />{" "}
          Published
        </label>
        <button className="primary-button" disabled={busy}>
          {busy ? "Saving…" : "Save product"}
        </button>
      </div>
    </form>
  );
}
export function AdminSectionProducts() {
  const { section = "store" } = useParams();
  return <SectionProducts key={section} section={section} />;
}

function SectionProducts({ section }: { section: string }) {
  const config = sections[section] || sections.store;
  const products = useResource<Product[]>("/admin/products"),
    crops = useResource<Crop[]>("/admin/crops"),
    pests = useResource<Pest[]>("/admin/pests");
  const [editing, setEditing] = useState<Product | null>(null),
    [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [allSections, setAllSections] = useState(false),
    [status, setStatus] = useState("all"),
    [collection, setCollection] = useState(""),
    [page, setPage] = useState(0),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [placement, setPlacement] = useState<Placement>({
    ...emptyPlacement,
    section,
  });
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const rows = useMemo(
    () =>
      (products.data || [])
        .filter((p) => !deletedIds.has(p.id))
        .filter((p) => ((allSections && query) || matchesPlacement(p, placement)))
        .filter((p) =>
          [p.name, p.brand, p.sku, ...(p.variants || []).map(v => v.sku)].join(" ").toLowerCase().includes(query.toLowerCase()),
        )
        .filter(
          (p) =>
            status === "all" || (status === "published" ? p.active : !p.active),
        )
        .filter((p) => matchesCollection(p, collection)),
    [products.data, deletedIds, placement, query, allSections, status, collection],
  );
  const visible = rows.slice(page * 10, page * 10 + 10);
  async function changeStatus(p: Product) {
    try {
      await api.put(`/admin/products/${p.id}`, { ...p, active: !p.active });
      products.reload();
      setMessage(p.active ? "Product unpublished." : "Product published.");
    } catch (e) {
      setError(messageFor(e));
    }
  }
  async function archive(p: Product) {
    if (!confirm(`Archive ${p.name}?`)) return;
    try {
      await api.delete(`/admin/products/${p.id}`);
      products.reload();
      setMessage("Product archived.");
    } catch (e) {
      setError(messageFor(e));
    }
  }
  async function deleteProduct(p: Product) {
    if (!window.confirm("Delete this product?")) return;
    setError("");
    setMessage("");
    try {
      await api.delete(`/admin/products/${encodeURIComponent(p.id)}/permanent`);
      setDeletedIds((ids) => new Set(ids).add(p.id));
      setEditing((current) => (current?.id === p.id ? null : current));
      setPage((current) =>
        Math.min(current, Math.max(0, Math.ceil((rows.length - 1) / 10) - 1)),
      );
      setMessage("Product deleted.");
    } catch (e) {
      setError(messageFor(e));
    }
  }
  return (
    <section className="commerce-page admin-page merch-admin">
      <div className="page-heading">
        <div>
          <h1>{config.title}</h1>
          <p>{rows.length} products</p>
        </div>
        <button
          className="primary-button"
          onClick={() =>
            setEditing({
              ...blankProduct(section),
              subCategory: placement.type,
              cropTags: placement.crop ? [placement.crop] : [],
              pestIds: placement.pest ? [placement.pest] : [],
            })
          }
        >
          Add product
        </button>
      </div>
      <Feedback error={error} message={message} />
      <Pending {...products} retry={products.reload} />
      {editing && (
        <ProductEditor
          key={editing.id || "new"}
          initial={editing}
          crops={crops.data || []}
          pests={pests.data || []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            products.reload();
            setMessage("Product saved.");
          }}
        />
      )}
      <PlacementFields
        value={placement}
        crops={crops.data ?? []}
        pests={pests.data ?? []}
        filter
        fixedSection
        onChange={(value) => {
          setPlacement(value);
          setPage(0);
        }}
      />
      <div className="merch-list-tools">
        <form role="search" onSubmit={e => { e.preventDefault(); setAllSections((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "all"); setQuery(search.trim()); setPage(0); }}>
          <input type="search" aria-label="Search products" placeholder="Name, brand or SKU"
            value={search} onChange={e => { setSearch(e.target.value); if (!e.target.value.trim()) { setQuery(""); setPage(0); } }} />
          <button type="submit" value="section">Search this section</button>
          <button type="submit" value="all">Search all sections</button>
        </form>
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select
          aria-label="Filter by recommendation collection"
          value={collection}
          onChange={(e) => {
            setCollection(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All collections</option>
          <option value="deals-of-the-day">Deals of the Day</option>
          <option value="best-selling">Best Selling Products</option>
          <option value="trending">Trending Products</option>
          <option value="season-wise">Season-wise Products</option>
          <option value="most-sold">Most Sold Products</option>
        </select>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Pack sizes</th>
              <th>Price from</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.name}</strong>
                  <small>{p.sku}</small>
                </td>
                <td>{p.variants?.length || 1}</td>
                <td>{money(p.pricePaise)}</td>
                <td>{p.active ? "Published" : "Draft"}</td>
                <td className="merch-table-actions">
                  <button
                    onClick={() =>
                      setEditing({
                        ...p,
                        mainSection: p.mainSection || section,
                        subCategory:
                          p.subCategory ||
                          (section === "categories"
                            ? p.categoryIds.find((id) =>
                                subcategories.some((c) => c.id === id),
                              )
                            : ""),
                      })
                    }
                  >
                    Edit
                  </button>
                  <button onClick={() => changeStatus(p)}>
                    {p.active ? "Unpublish" : "Publish"}
                  </button>
                  <button onClick={() => archive(p)}>Archive</button>
                  <Link to={`/product/${p.id}`}>View</Link>
                  <button
                    type="button"
                    className="merch-delete"
                    onClick={() => deleteProduct(p)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p>No products match this section and filter.</p>}
      </div>
      <div className="merch-pagination">
        <button disabled={page === 0} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>
          Page {page + 1} of {Math.max(1, Math.ceil(rows.length / 10))}
        </span>
        <button
          disabled={(page + 1) * 10 >= rows.length}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}

type UseRows = { cells: string[] }[];
function UseTable({ rows, change }: { rows: UseRows; change: (rows: UseRows) => void }) {
  const [pasteError, setPasteError] = useState("");
  const [replacement, setReplacement] = useState<UseRows | null>(null);
  const headings = rows[0]?.cells ?? [];
  const width = headings.length;

  function pasteTable(event: ClipboardEvent<HTMLTextAreaElement>) {
    event.preventDefault();
    setPasteError("");
    setReplacement(null);
    const html = event.clipboardData.getData("text/html");
    const table = html ? new DOMParser().parseFromString(html, "text/html").querySelector("table") : null;
    if (table?.querySelector("table, [rowspan]:not([rowspan='1']), [colspan]:not([colspan='1'])")) {
      setPasteError("Split merged cells and remove nested tables in Word before pasting.");
      return;
    }
    const cells = table
      ? Array.from(table.rows, row => Array.from(row.cells, cell => cell.textContent ?? ""))
      : event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").split("\n").map(row => row.split("\t"));
    const pasted = cells.map(row => ({ cells: row.map(cell => cell.trim()) }))
      .filter(row => row.cells.some(Boolean));
    const columns = pasted[0]?.cells.length ?? 0;
    if (columns < 2 || columns > 12 || pasted.length < 2 || pasted.length > 101 ||
        pasted[0].cells.some(cell => !cell) ||
        pasted.some(row => row.cells.length !== columns || row.cells.some(cell => cell.length > 500))) {
      setPasteError("Copy a rectangular table with 2–12 named columns, 1–100 data rows and up to 500 characters per cell.");
      return;
    }
    if (rows.length) setReplacement(pasted);
    else change(pasted);
  }

  return <fieldset style={{minWidth: 0, maxWidth: "100%"}}>
    <legend>How to Use table</legend>
    <label>
      Paste table from Word
      <textarea rows={2} value="" onChange={() => {}} onPaste={pasteTable}
        placeholder="Copy the table with its headings, then paste here." />
    </label>
    {pasteError && <p role="alert">{pasteError}</p>}
    {replacement && <div>
      <p role="status">Pasted {replacement.length - 1} data rows. Replace the current table?</p>
      <button type="button" onClick={() => { change(replacement); setReplacement(null); }}>Replace table</button>
      <button type="button" onClick={() => setReplacement(null)}>Cancel</button>
    </div>}
    {!width ? <button type="button" onClick={() => change([
      { cells: ["Product", "Formulation", "Recommended dose per litre of water", "Recommended dose per acre"] },
      { cells: ["", "", "", ""] },
    ])}>+ Add How to Use table</button> : <>
    <p>Edit headings in the first row. Scroll sideways for more columns.</p>
    <div style={{overflowX:"auto"}}>
      <table style={{width:"100%", borderCollapse:"collapse"}}><tbody>
        {rows.map(({cells}, r) => <tr key={r}>
          {cells.map((cell,c) => <td key={c} style={{minWidth:170, padding:4, border:"1px solid #b9c8ba"}}>
            <textarea rows={2} required={!r} maxLength={500} value={cell}
              aria-label={r ? "Row "+r+", "+headings[c] : "Heading "+(c+1)}
              onChange={e => change(rows.map((row,i) => i===r ? {cells: cells.map((v,j)=>j===c ? e.target.value : v)} : row))}/>
            {!r && width>2 && <button type="button" onClick={()=>change(rows.map(row=>({cells:row.cells.filter((_,j)=>j!==c)})))}>Remove column {c+1}</button>}
          </td>)}
          <td>{r>0 && rows.length>2 && <button type="button" onClick={()=>change(rows.filter((_,i)=>i!==r))}>Remove row {r}</button>}</td>
        </tr>)}
      </tbody></table>
    </div>
    <button type="button" disabled={rows.length>=101} onClick={()=>change([...rows,{cells:Array(width).fill("")}])}>+ Add row</button>
    <button type="button" disabled={width>=12} onClick={()=>change(rows.map(row=>({cells:[...row.cells,""]})))}>+ Add column</button>
    <button type="button" onClick={() => { change([]); setReplacement(null); }}>Remove table</button>
    </>}
  </fieldset>;
}
