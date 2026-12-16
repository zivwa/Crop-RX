import { ProductEditor, blankProduct } from "../admin/AdminMerchandising";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  money,
  messageFor,
  type Category,
  type Order,
  type Profile,
  type Report,
  type StoreSettings,
} from "../services/commerce";
import type { Crop, Pest, Product } from "../types/catalog";
import { Feedback, Pending, useResource } from "./CommercePages";
import { useAuth } from "../auth/AuthContext";

function ListSearch({ label, onSearch }: { label: string; onSearch: (value: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form role="search" className="button-row" onSubmit={event => {
      event.preventDefault();
      onSearch(text.trim().toLowerCase());
    }}>
      <input type="search" aria-label={label} placeholder={label} value={text}
        onChange={event => { setText(event.target.value); if (!event.target.value.trim()) onSearch(""); }} />
      <button className="primary-button" type="submit">Search</button>
    </form>
  );
}

export function AdminOverview({ reports = false }: { reports?: boolean }) {
  const resource = useResource<Report>("/admin/reports", 20000);
  const data = resource.data;
  return (
    <section className="commerce-page admin-page">
      <h1>{reports ? "Reports & analytics" : "Store overview"}</h1>
      <p>Current activity from your saved store data.</p>
      <Pending {...resource} retry={resource.reload} />
      {data && (
        <>
          <dl className="report-summary">
            <div>
              <dt>Orders</dt>
              <dd>{data.orders}</dd>
            </div>
            <div>
              <dt>Customers</dt>
              <dd>{data.customers}</dd>
            </div>
            <div>
              <dt>Active products</dt>
              <dd>{data.products}</dd>
            </div>
            <div>
              <dt>Collected, including test payments</dt>
              <dd>{money(data.collectedPaise)}</dd>
            </div>
          </dl>
          <h2>Orders by status</h2>
          {Object.keys(data.ordersByStatus).length ? (
            <div className="report-statuses">
              {Object.entries(data.ordersByStatus).map(([status, count]) => (
                <p key={status}>
                  <span>{status.replaceAll("_", " ")}</span>
                  <strong>{count}</strong>
                </p>
              ))}
            </div>
          ) : (
            <p>No orders yet. New orders will appear here after checkout.</p>
          )}
          <div className="button-row">
            <Link className="primary-button" to="/admin/orders">
              Manage orders
            </Link>
            <Link to="/admin/products">Manage products</Link>
          </div>
        </>
      )}
    </section>
  );
}
export function AdminProducts() {
  const resource = useResource<Product[]>("/admin/products"),
    categories = useResource<Category[]>("/admin/categories"),
    crops = useResource<Crop[]>("/admin/crops"),
    pests = useResource<Pest[]>("/admin/pests");
  const [editing, setEditing] = useState<Product | "new" | null>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function archive(p: Product) {
    if (
      !confirm(
        `Archive ${p.name}? It will be removed from the public catalogue. Existing orders are kept.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/admin/products/${p.id}`);
      setMessage("Product archived.");
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  const [query, setQuery] = useState("");
  const matches = resource.data?.filter(p => [p.name, p.brand, p.sku, ...(p.variants ?? []).map(v => v.sku)].join(" ").toLowerCase().includes(query));
  return (
    <section className="commerce-page admin-page">
      <div className="page-heading">
        <h1>Manage products</h1>
        <button
          className="primary-button"
          disabled={busy}
          onClick={() => {
            setEditing("new");
            setError("");
            setMessage("");
          }}
        >
          Add product
        </button>
      </div>
      <ListSearch label="Search inventory by product, brand or SKU" onSearch={setQuery} />
      {query && matches?.length === 0 && <p role="status">No matches found.</p>}
      <Feedback error={error} message={message} />
      <Pending {...resource} retry={resource.reload} />
      <Pending {...categories} retry={categories.reload} />
      {editing && (
        <ProductEditor
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? blankProduct("store") : editing}
          crops={crops.data ?? []}
          pests={pests.data ?? []}
          categories={categories.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setMessage("Product saved.");
            resource.reload();
          }}
        />
      )}
      {resource.data && (
        <div className="table-scroll">
          <table>
            <caption>Product inventory</caption>
            <thead>
              <tr>
                <th>Name / SKU</th>
                <th>Price</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {matches?.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <small>{p.sku}</small>
                  </td>
                  <td>{money(p.pricePaise)}</td>
                  <td>{p.active ? "Active" : "Archived"}</td>
                  <td>
                    <div className="button-row">
                      <button
                        disabled={busy}
                        onClick={() => {
                          setEditing(p);
                          setError("");
                        }}
                      >
                        Edit
                      </button>
                      <button
                        disabled={busy || !p.active}
                        onClick={() => archive(p)}
                      >
                        Archive
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {resource.data.length === 0 && (
            <p>No products yet. Add your first product.</p>
          )}
        </div>
      )}
    </section>
  );
}
export function AdminCategories() {
  const resource = useResource<Category[]>("/admin/categories");
  const [editing, setEditing] = useState<Category | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const input = {
        slug: f.get("slug"),
        name: f.get("name"),
        active: f.get("active") === "on",
        sortOrder: Number(f.get("sortOrder")),
      };
      if (editing) await api.put(`/admin/categories/${editing.id}`, input);
      else await api.post("/admin/categories", input);
      setEditing(null);
      form.reset();
      setMessage("Category saved.");
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(c: Category) {
    if (!confirm(`Delete category ${c.name}?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/admin/categories/${c.id}`);
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  const [query, setQuery] = useState("");
  const matches = resource.data?.filter(c => [c.name, c.slug].join(" ").toLowerCase().includes(query));
  return (
    <section className="commerce-page admin-page">
      <h1>Manage categories</h1>
      <ListSearch label="Search categories by name or slug" onSearch={setQuery} />
      {query && matches?.length === 0 && <p role="status">No matches found.</p>}
      <Feedback error={error} message={message} />
      <Pending {...resource} retry={resource.reload} />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Visibility</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {matches?.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.slug}</td>
                <td>{c.active ? "Active" : "Hidden"}</td>
                <td>
                  <div className="button-row">
                    <button disabled={busy} onClick={() => setEditing(c)}>
                      Edit
                    </button>
                    <button disabled={busy} onClick={() => remove(c)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>{editing ? "Edit category" : "Add category"}</h2>
      <form
        key={editing?.id ?? "new"}
        className="commerce-form"
        onSubmit={save}
      >
        <label>
          Name
          <input
            name="name"
            defaultValue={editing?.name ?? ""}
            maxLength={120}
            required
          />
        </label>
        <label>
          Slug
          <input
            name="slug"
            defaultValue={editing?.slug ?? ""}
            readOnly={!!editing}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            maxLength={80}
            required
          />
        </label>
        <label>
          Display order
          <input
            type="number"
            name="sortOrder"
            defaultValue={editing?.sortOrder ?? 0}
            min={0}
            required
          />
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            name="active"
            defaultChecked={editing?.active ?? true}
          />
          Active
        </label>
        <div className="button-row">
          <button className="primary-button" disabled={busy}>
            Save category
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)}>
              Cancel edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
const transitions: Record<string, string[]> = {
  PLACED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  PAYMENT_PENDING: ["CANCELLED"],
};
export function AdminOrders() {
  const resource = useResource<Order[]>("/admin/orders", 15000);
  const [selected, setSelected] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function update(o: Order, status: string) {
    if (
      status === "CANCELLED" &&
      !confirm("Cancel this order?")
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api.patch(`/admin/orders/${o.id}/status`, { status });
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  const [query, setQuery] = useState("");
  const matches = resource.data?.slice().sort((a,b) => b.createdAt.localeCompare(a.createdAt)).filter(o => [o.id, o.razorpayOrderId, o.razorpayPaymentId, o.paymentMethod, o.paymentStatus, o.address.name, o.address.phone, o.address.city, o.address.postalCode, o.status.replaceAll("_", " ")].join(" ").toLowerCase().includes(query));
  return (
    <section className="commerce-page admin-page">
      <h1>Manage orders</h1>
      <ListSearch label="Search by order, payment ID, recipient, phone, city or status" onSearch={setQuery} />
      {query && matches?.length === 0 && <p role="status">No matches found.</p>}
      <Feedback error={error} />
      <Pending {...resource} retry={resource.reload} />
      {resource.data?.length === 0 && <p>No orders have been placed.</p>}
      <div className="admin-orders">
        {matches?.map((o) => (
          <article key={o.id}>
            <div className="page-heading">
              <button
                className="order-toggle"
                onClick={() => setSelected(selected === o.id ? null : o.id)}
                aria-expanded={selected === o.id}
              >
                <strong>Order {o.id.slice(0, 8)}</strong>
                <small>{new Date(o.createdAt).toLocaleString("en-IN")}</small>
              </button>
              <span className="status-badge">
                {o.status.replaceAll("_", " ")}
              </span>
              <strong>{money(o.totalPaise)}</strong>
            </div>
            <p>
              {o.address.name} · {o.paymentMethod === "RAZORPAY_TEST" ? "Razorpay (test)" : o.paymentMethod} ·{" "}
              {o.paymentStatus.replaceAll("_", " ")}
            </p>
            {selected === o.id && (
              <div className="order-expanded">
                <p className="order-reference">{o.id}</p>
                {o.razorpayOrderId && <p>Razorpay order ID · {o.razorpayOrderId}</p>}
                {o.razorpayPaymentId && <p>Razorpay payment ID · {o.razorpayPaymentId}</p>}
                <p>
                  {o.address.line1}, {o.address.city}, {o.address.state}{" "}
                  {o.address.postalCode}
                  <br />
                  {o.address.phone}
                </p>
                {o.items.map((l) => (
                  <p key={l.productId}>
                    {l.name} × {l.quantity} —{" "}
                    {money(l.quantity * l.unitPricePaise)}
                  </p>
                ))}
                <div className="button-row">
                  {transitions[o.status]?.map((status) => (
                    <button
                      disabled={busy}
                      onClick={() => update(o, status)}
                      key={status}
                    >
                      {status === "CANCELLED"
                        ? "Cancel order"
                        : `Mark ${status.toLowerCase()}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
export function AdminCustomers() {
  const resource = useResource<Profile[]>("/admin/customers");
  const { user } = useAuth();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function toggle(c: Profile) {
    if (!confirm(`${c.enabled ? "Disable" : "Enable"} ${c.email}?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.patch(`/admin/customers/${c.id}`, { enabled: !c.enabled });
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  async function removeAdmin(c: Profile) {
    if (
      !confirm(
        `Permanently remove administrator ${c.name || c.email} (${c.email})? Their sign-in account will be deleted.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/admin/customers/${encodeURIComponent(c.id)}`);
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  const [query, setQuery] = useState("");
  const matches = resource.data?.filter(c => [c.name, c.email, c.phone].join(" ").toLowerCase().includes(query));
  return (
    <section className="commerce-page admin-page">
      <h1>Manage customers</h1>
      <p>Disabling a customer blocks their active session and future login.</p>
      <ListSearch label="Search customers by name, email or phone" onSearch={setQuery} />
      {query && matches?.length === 0 && <p role="status">No matches found.</p>}
      <Feedback error={error} />
      <Pending {...resource} retry={resource.reload} />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email / phone</th>
              <th>Role</th>
              <th>Account</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {matches?.map((c) => (
              <tr key={c.id}>
                <td>{c.name || "Not provided"}</td>
                <td>
                  {c.email}
                  <small>{c.phone}</small>
                </td>
                <td>{c.role}</td>
                <td>{c.enabled ? "Enabled" : "Disabled"}</td>
                <td>
                  {c.role === "ADMIN" ? (
                    <button
                      className="admin-danger"
                      disabled={busy || c.id === user?.uid}
                      onClick={() => removeAdmin(c)}
                    >
                      Remove admin
                    </button>
                  ) : (
                    <button disabled={busy} onClick={() => toggle(c)}>
                      {c.enabled ? "Disable" : "Enable"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
export function AdminSettings() {
  const resource = useResource<StoreSettings>("/admin/settings");
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.put("/admin/settings", input);
      setMessage("Store settings saved.");
      resource.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="commerce-page admin-page">
      <h1>Admin settings</h1>
      <Pending {...resource} retry={resource.reload} />
      <Feedback error={error} message={message} />
      {resource.data && (
        <form className="commerce-form" onSubmit={save}>
          <label>
            Store name
            <input
              name="storeName"
              defaultValue={resource.data.storeName}
              maxLength={120}
              required
            />
          </label>
          <label>
            Contact email
            <input
              type="email"
              name="contactEmail"
              defaultValue={resource.data.contactEmail}
              maxLength={254}
              required
            />
          </label>
          <label>
            Support phone
            <input
              name="supportPhone"
              defaultValue={resource.data.supportPhone}
              maxLength={25}
            />
          </label>
          <button className="primary-button" disabled={busy}>
            {busy ? "Saving…" : "Save settings"}
          </button>
        </form>
      )}
    </section>
  );
}
export function AdminInbox() {
  const resource = useResource<
    {
      id: string;
      details: { name: string; email: string; message: string };
      createdAt: string;
    }[]
  >("/admin/contacts");
  return (
    <section className="commerce-page admin-page">
      <h1>Contact inbox</h1>
      <Pending {...resource} retry={resource.reload} />
      {resource.data?.length === 0 && <p>No messages yet.</p>}
      <div className="admin-orders">
        {resource.data
          ?.slice()
          .reverse()
          .map((c) => (
            <article key={c.id}>
              <h2>{c.details.name}</h2>
              <p>
                {c.details.email} ·{" "}
                {new Date(c.createdAt).toLocaleString("en-IN")}
              </p>
              <p className="contact-message">{c.details.message}</p>
            </article>
          ))}
      </div>
    </section>
  );
}
