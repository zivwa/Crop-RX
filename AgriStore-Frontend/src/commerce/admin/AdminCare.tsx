import { editableStages } from "../../lib/crop-stages";
import { ResilientImage } from "../../components/ResilientImage";
import { verifyImage } from "../services/images";
import { useState, type FormEvent } from "react";
import { api, resolveMediaUrl } from "../services/api";
import { messageFor } from "../services/commerce";
import { Feedback, Pending, useResource } from "../pages/CommercePages";
import type { Crop, CropStage, Pest } from "../types/catalog";
import "./merchandising-admin.css";

export default function AdminCare({ kind }: { kind: "crops" | "pests" }) {
  const records = useResource<(Crop | Pest)[]>(`/admin/${kind}`);
  const crops = useResource<Crop[]>(kind === "pests" ? "/admin/crops" : null);
  const [editing, setEditing] = useState<Crop | Pest | "new" | null>(null);
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [search, setSearch] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageStatus, setImageStatus] = useState<{ text: string; failed?: boolean } | null>(null);
  const [cropIds, setCropIds] = useState<string[]>([]);
  const [stages, setStages] = useState<CropStage[]>([]);
  const [displayIn, setDisplayIn] = useState("both");
  function changeStage(id: string, change: Partial<CropStage>) {
    setStages((current) =>
      current.map((stage) =>
        stage.id === id ? { ...stage, ...change } : stage,
      ),
    );
  }
  function moveStage(index: number, direction: -1 | 1) {
    setStages((current) => {
      const next = [...current];
      [next[index], next[index + direction]] = [
        next[index + direction],
        next[index],
      ];
      return next;
    });
  }
  function open(record: Crop | Pest | "new") {
    setError("");
    setMessage("");
    setImageUrl(record === "new" ? "" : record.imageUrl || "");
    setImageStatus(null);
    setDisplayIn(record !== "new" && "displayIn" in record ? record.displayIn ?? "both" : "both");
    setCropIds(record !== "new" && "cropIds" in record ? record.cropIds : []);
    setStages(
      record !== "new" && !("cropIds" in record) ? editableStages(record) : [],
    );
    setEditing(record);
  }
  const row = editing && editing !== "new" ? editing : null;
  const rows = (records.data || []).filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()),
  );
  async function upload(
    file: File | undefined,
    form: HTMLFormElement | null,
    stage?: CropStage,
  ) {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    if (!stage) setImageStatus({ text: `Uploading ${file.name}…` });
    try {
      if (!file.size || file.size > 5 * 1024 * 1024)
        throw new Error("Choose a nonempty image up to 5 MB.");
      const fields = form ? new FormData(form) : null;
      const name = String(fields?.get("name") ?? "").trim();
      if (!name) throw new Error("Enter a name before choosing an image.");
      if (stage && !stage.name.trim()) throw new Error("Enter the stage name before choosing its image.");
      if (kind === "pests" && !cropIds[0]) throw new Error("Select a linked crop before choosing an image.");
      const cropName = /^(rice|paddy( \/ rice)?)$/i.test(name) ? "Rice" : name;
      const data = new FormData();
      data.append("file", file);
      const { data: { url } } = await api.post<{ url: string }>("/admin/media", data, {
        params: kind === "pests"
          ? { section: "pest-image", crop: cropIds[0], pest: name }
          : { section: stage ? "stage-image" : "crop-image", crop: cropName, stage: stage?.name },
      });
      await verifyImage(url, file.name);
      if (stage) {
        changeStage(stage.id, { imageUrl: url });
      } else {
        setImageUrl(url);
        setImageStatus({ text: `${file.name} uploaded. Select Save to apply it.` });
      }
    } catch (e) {
      if (stage) setError(messageFor(e));
      else setImageStatus({ text: messageFor(e), failed: true });
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget),
      name = String(f.get("name") || "").trim();
    const slug = String(row?.slug || f.get("slug") || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const data = {
      id: row?.id || slug,
      slug,
      name,
      imageUrl: imageUrl.trim(),
      description: String(f.get("description") || ""),
      ...(kind === "pests"
        ? {
            kind: String(f.get("issueKind") || "pest"),
            symptoms: String(f.get("symptoms") || ""),
            cropIds,
          }
        : {
            displayIn: String(f.get("displayIn") || "both"),
            stages: stages.map((stage) => ({
              ...stage,
              name: stage.name.trim(),
              imageUrl: stage.imageUrl.trim(),
            })),
          }),
    };
    try {
      if (kind === "pests" && !cropIds.length)
        throw new Error("Choose at least one linked crop.");
      if (data.imageUrl && data.imageUrl !== row?.imageUrl)
        await verifyImage(data.imageUrl);
      if (kind === "crops") {
        const before = row && !("cropIds" in row) ? editableStages(row) : [];
        await Promise.all(
          stages
            .filter(
              (stage) =>
                stage.imageUrl.trim() &&
                !before.some(
                  (old) =>
                    old.id === stage.id &&
                    old.imageUrl === stage.imageUrl.trim(),
                ),
            )
            .map((stage) =>
              verifyImage(stage.imageUrl.trim(), stage.name || "Stage image"),
            ),
        );
      }
      if (row) await api.put(`/admin/${kind}/${row.id}`, data);
      else await api.post(`/admin/${kind}`, data);
      setEditing(null);
      setMessage("Saved.");
      records.reload();
      if (kind === "crops") crops.reload();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(item: Crop | Pest) {
    if (!confirm(`Delete ${item.name}?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/admin/${kind}/${item.id}`);
      records.reload();
      setMessage("Deleted.");
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="commerce-page admin-page merch-admin">
      <div className="page-heading">
        <div>
          <h1>Manage {kind === "crops" ? "crops" : "pests and diseases"}</h1>
          <p>
            {kind === "crops"
              ? "Choose where each crop appears. Growing stages are used in Complete Crop Kit."
              : "Pests and diseases appear under each linked crop on Pest Control."}
          </p>
        </div>
        <button
          className="primary-button"
          disabled={busy}
          onClick={() => open("new")}
        >
          Add {kind === "crops" ? "crop" : "pest or disease"}
        </button>
      </div>
      <Feedback error={error} message={message} />
      <Pending {...records} retry={records.reload} />
      <div className="merch-list-tools">
        <input
          placeholder={`Search ${kind}`}
          aria-label={`Search ${kind}`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {editing && (
        <form className="merch-editor" key={row?.id || "new"} onSubmit={save}>
          <div className="merch-editor-head">
            <h2>
              {row ? "Edit" : "Add"}{" "}
              {kind === "crops" ? "crop" : "pest or disease"}
            </h2>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(null)}
            >
              Close
            </button>
          </div>
          <div className="merch-form-grid">
            {kind === "crops" && (
              <label>
                Display in
                <select name="displayIn" value={displayIn} onChange={(event) => setDisplayIn(event.target.value)}>
                  <option value="both">Both sections</option>
                  <option value="crop-kit">Complete Crop Kit</option>
                  <option value="pest-control">Pest Control</option>
                </select>
              </label>
            )}
            <label>
              Name
              <input
                name="name"
                required
                maxLength={120}
                defaultValue={row?.name || ""}
              />
            </label>
            <label>
              Slug
              <input
                name="slug"
                pattern={String.raw`[a-z0-9\-]+`}
                defaultValue={row?.slug || ""}
                placeholder="Generated from name"
                readOnly={!!row}
              />
            </label>
            <label className="merch-wide">
              Upload image
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                aria-describedby="care-image-help"
                disabled={busy}
                onChange={(e) => {
                  void upload(e.target.files?.[0], e.target.form);
                  e.target.value = "";
                }}
              />
              <small id="care-image-help">PNG, JPEG or WebP, up to 5 MB.</small>
            </label>
            {imageStatus && (
              <div className="merch-wide">
                {imageStatus.failed
                  ? <Feedback error={imageStatus.text} />
                  : <p role="status">{imageStatus.text}</p>}
              </div>
            )}
            {imageUrl.trim() && (
              <ResilientImage
                className="care-image-preview"
                src={resolveMediaUrl(imageUrl)}
                alt="Image preview"
                width={160}
                height={105}
              />
            )}
            <label className="merch-wide">
              Description
              <textarea
                name="description"
                rows={3}
                defaultValue={row?.description || ""}
              />
            </label>
            {kind === "pests" && (
              <>
                <label>
                  Type
                  <select
                    name="issueKind"
                    defaultValue={(row as Pest | null)?.kind ?? "pest"}
                  >
                    <option value="pest">Pest</option>
                    <option value="disease">Disease</option>
                  </select>
                </label>
                <label className="merch-wide">
                  Symptoms
                  <textarea
                    name="symptoms"
                    rows={3}
                    defaultValue={(row as Pest | null)?.symptoms || ""}
                  />
                </label>
                <fieldset className="merch-repeat merch-wide care-linked-crops" disabled={busy}>
                  <legend>Linked crops</legend>
                  {crops.loading && <p role="status">Loading crops…</p>}
                  {crops.error && (
                    <div>
                      <Feedback error={crops.error} />
                      <button type="button" onClick={crops.reload}>Retry loading crops</button>
                    </div>
                  )}
                  {crops.data?.length === 0 && (
                    <p>Add a crop in <a href="/admin/crops">Manage crops</a> first.</p>
                  )}
                  <div className="care-crop-options">
                    {crops.data?.map((crop) => (
                      <label key={crop.id}>
                        <input
                          type="checkbox"
                          checked={cropIds.includes(crop.id)}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setCropIds((current) =>
                              checked
                                ? [...current, crop.id]
                                : current.filter((id) => id !== crop.id),
                            );
                          }}
                        />
                        {crop.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
          </div>
          {kind === "crops" && displayIn !== "pest-control" && (
            <fieldset className="merch-repeat">
              <legend>Growing stages</legend>
              <p>
                Enter the length of each stage in days. The storefront
                calculates day ranges from the order below.
              </p>
              {stages.map((stage, index) => (
                <fieldset
                  className="merch-repeat crop-stage-editor"
                  key={stage.id}
                  disabled={busy}
                >
                  <legend>Stage {index + 1}</legend>
                  <div className="merch-form-grid">
                    <label>
                      Stage name
                      <input
                        required
                        maxLength={120}
                        value={stage.name}
                        onChange={(event) =>
                          changeStage(stage.id, { name: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Duration in days
                      <input
                        required
                        type="number"
                        min="1"
                        max="3650"
                        step="1"
                        value={stage.days || ""}
                        onChange={(event) =>
                          changeStage(stage.id, {
                            days: Number(event.target.value),
                          })
                        }
                      />
                    </label>

                    <label>
                      Upload stage image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(event) => {
                          void upload(event.target.files?.[0], event.target.form, stage);
                          event.target.value = "";
                        }}
                      />
                    </label>
                    {stage.imageUrl.trim() && (
                      <ResilientImage
                        className="care-image-preview"
                        src={resolveMediaUrl(stage.imageUrl)}
                        alt="Stage image preview"
                        width={160}
                        height={105}
                      />
                    )}
                  </div>
                  <div className="button-row">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveStage(index, -1)}
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      disabled={index === stages.length - 1}
                      onClick={() => moveStage(index, 1)}
                    >
                      Move down
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStages((current) =>
                          current.filter((item) => item.id !== stage.id),
                        )
                      }
                    >
                      Remove stage
                    </button>
                  </div>
                </fieldset>
              ))}
              <button
                type="button"
                className="merch-add-row"
                disabled={busy || stages.length >= 30}
                onClick={() =>
                  setStages((current) => [
                    ...current,
                    {
                      id: crypto.randomUUID(),
                      name: "",
                      days: 0,
                      imageUrl: "",
                    },
                  ])
                }
              >
                Add stage
              </button>
            </fieldset>
          )}
          <button className="primary-button" disabled={busy || (kind === "pests" && !crops.data?.length)}>
            {busy ? "Please wait…" : "Save"}
          </button>
        </form>
      )}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              {kind === "pests" && <th>Type</th>}
              <th>{kind === "pests" ? "Linked crops" : "Description"}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.slug}</td>
                {"cropIds" in item && (
                  <td>{item.kind === "disease" ? "Disease" : "Pest"}</td>
                )}
                <td>
                  {"cropIds" in item
                    ? item.cropIds
                        .map(
                          (id) =>
                            crops.data?.find((crop) => crop.id === id)?.name ??
                            id,
                        )
                        .join(", ")
                    : item.description}
                </td>
                <td className="merch-table-actions">
                  <button disabled={busy} onClick={() => open(item)}>
                    Edit
                  </button>
                  <button onClick={() => remove(item)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No records found.</p>}
      </div>
    </section>
  );
}
