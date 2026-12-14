import React, { useEffect, useState } from "react";
import { Bug, Leaf, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { ResilientImage } from "../../components/ResilientImage";
import { resolveMediaUrl } from "../../commerce/services/api";

export default function GuideRow({ records, disease, selected, onSelect }) {
  const label = disease ? "Diseases" : "Pests";
  const query = "(max-width: 700px)";
  const [size, setSize] = useState(() => window.matchMedia(query).matches ? 3 : 5);
  const selectedIndex = records.findIndex(record => record.id === selected);
  const [page, setPage] = useState(0);
  useEffect(() => {
    const media = window.matchMedia(query);
    const resize = () => setSize(media.matches ? 3 : 5);
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (selectedIndex >= 0) setPage(Math.floor(selectedIndex / size));
  }, [selectedIndex, size]);
  const pages = Math.ceil(records.length / size);
  const current = Math.min(page, Math.max(0, pages - 1));
  return (
    <div className={`pest-issue-row ${records.length ? "" : "is-empty"}`}>
      <div className="guide-row-heading">
        <h3>{disease ? <Leaf size={17} /> : <Bug size={17} />}{label}</h3>
      </div>
      {records.length ? <div className="guide-row-content">
        {pages > 1 && <button type="button" aria-label={`Previous ${label.toLowerCase()}`} disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft size={14} /></button>}
        <div className="pest-issue-options" role="group" aria-label={label}>
          {records.slice(current * size, (current + 1) * size).map(({id, name, imageUrl}) => (
            <button type="button" key={id} className={`pest-issue-option ${selected === id ? "is-selected" : ""}`}
              aria-pressed={selected === id} onClick={() => onSelect(id)}>
              <ResilientImage src={resolveMediaUrl(imageUrl)} alt="" loading="lazy" />
              {selected === id && <span className="pest-check"><Check size={12} /></span>}
              <span>{name}</span>
            </button>
          ))}
        </div>

        {pages > 1 && <button type="button" aria-label={`Next ${label.toLowerCase()}`} disabled={current + 1 === pages} onClick={() => setPage(current + 1)}><ChevronRight size={14} /></button>}
      </div> : <p>No {label.toLowerCase()} listed for this crop.</p>}
    </div>
  );
}
