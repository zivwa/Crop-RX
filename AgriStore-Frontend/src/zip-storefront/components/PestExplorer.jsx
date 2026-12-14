import GuideRow from "./GuideRow";
import React, { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bug,
  Leaf,
  Check,
  ScanSearch,
  Sprout,
  Headphones,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { linkedGuides } from "../crop-kit-data";
import { resolveMediaUrl } from "../../commerce/services/api";
import { ResilientImage } from "../../components/ResilientImage";

export default function PestExplorer({ crops, records, ready, renderProduct, getProducts, onAskExpert }) {
  const [params, setParams] = useSearchParams();
  const requested = params.get("crop")?.toLowerCase();
  const crop = crops.find(c => [c.slug, c.name].some(value => value?.toLowerCase() === requested)) ?? crops[0];
  const { pests, diseases, issueId, issue } = linkedGuides(crop, records, params.get("issue"));
  const products = issue ? getProducts(crop, issue) : [];
  const cropPicker = useRef(null);
  useEffect(() => {
    const picker = cropPicker.current;
    const selected = picker?.querySelector('[aria-pressed="true"]');
    if (!selected) return;
    const left = selected.offsetLeft;
    if (
      left < picker.scrollLeft ||
      left + selected.offsetWidth > picker.scrollLeft + picker.clientWidth
    ) {
      picker.scrollLeft =
        left - (picker.clientWidth - selected.offsetWidth) / 2;
    }
  }, [crop?.id]);
  if (!crop) return <p role="status">{ready ? "No crops are available yet." : "Loading crops…"}</p>;
  function update(changes) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes))
      value ? next.set(key, value) : next.delete(key);
    setParams(next, { preventScrollReset: true });
  }
  return (
    <>
      <div className="pest-page-heading">
        <div>
          <h1>Pest Control</h1>
          <p>Choose your crop. Compare the signs. Find the next step.</p>
        </div>
        <button className="outline-button" onClick={onAskExpert}>
          <Headphones size={17} />
          Ask an Expert
        </button>
      </div>
      <section
        className="pest-explorer panel"
        aria-label="Crop pest and disease explorer"
      >
        <div
          className="pest-crop-picker"
          ref={cropPicker}
          role="group"
          aria-label="Choose your crop"
        >
          {crops.map((c) => (
            <button
              type="button"
              key={c.id}
              aria-pressed={crop.id === c.id}
              className={`pest-crop-option ${crop.id === c.id ? "is-selected" : ""}`}
              onClick={() => update({ crop: c.slug, issue: null, stage: null })}
            >
              <ResilientImage src={resolveMediaUrl(c.imageUrl)} alt="" />
              {crop.id === c.id && (
                <span className="pest-check">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <span>{c.name}</span>
            </button>
          ))}
        </div>
        <div className="pest-explorer-layout">
          <div className="pest-explorer-main">
            <div className="pest-explorer-toolbar">
              <h2>
                Explore pests & diseases <span>({crop.name})</span>
              </h2>

            </div>
            <GuideRow key={`pests-${crop.id}`} records={pests} selected={issueId} onSelect={id => update({ issue: id })} />
            <GuideRow key={`diseases-${crop.id}`} disease records={diseases} selected={issueId} onSelect={id => update({ issue: id })} />
          </div>
          <aside
            className="pest-detail"
            aria-label="Selected pest or disease details"
            aria-live="polite"
            aria-atomic="true"
          >
            {issue ? (
              <>
                <div className="pest-detail-photo">
                  <span className="pest-selected-label">
                    <Check size={12} />
                    Selected
                  </span>
                  <ResilientImage
                    src={resolveMediaUrl(issue.imageUrl)}
                    alt={`${issue.name} reference photograph`}
                  />
                </div>
                <div className="pest-detail-body">
                  <span className="pest-detail-kind">
                    {issue.kind === "disease" ? "Disease" : "Pest"} guide · {crop.name}
                  </span>
                  <h2>{issue.name}</h2>
                  <dl>
                    <div>
                      <dt>
                        <ScanSearch size={16} />
                        Description
                      </dt>
                      <dd>{issue.description || "No description provided."}</dd>
                    </div>
                    <div>
                      <dt>
                        <Bug size={16} />
                        Signs to look for
                      </dt>
                      <dd>{issue.symptoms || "No symptoms provided."}</dd>
                    </div>

                  </dl>
                </div>
              </>
            ) : (
              <div className="pest-detail-empty">
                <Sprout size={35} />
                <h2>No guides listed for {crop.name} yet</h2>
                <button type="button" className="outline-button" onClick={onAskExpert}>
                  <Headphones size={17} /> Ask an Expert
                </button>
              </div>
            )}
          </aside>
        </div>
      </section>
      <section
        className="pest-solutions panel"
        aria-labelledby="pest-solutions-title"
      >
        <div className="pest-solutions-heading">
          <div>
            <h2 id="pest-solutions-title">Solutions</h2>
            <p>
              {issue
                ? `${issue.name} · ${crop.name}`
                : `${crop.name} crop protection`}
            </p>
          </div>
        </div>
        <p className="pest-product-note">
          Explore crop protection products and equipment. Confirm the crop and
          pest on the product label with an agri expert before use.
        </p>
        {issue ? (
          <div className="pest-solutions-grid">
            {products.map((product) => (
              <React.Fragment key={product.id}>
                {renderProduct(product)}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <p className="pest-no-solutions">
            Choose a pest or disease to explore products.
          </p>
        )}
      </section>
    </>
  );
}
