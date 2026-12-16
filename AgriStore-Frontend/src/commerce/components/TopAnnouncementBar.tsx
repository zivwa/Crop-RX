import { useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { PackageCheck, Pause, Phone, Play, ShieldCheck, Truck } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { supportPhoneHref, supportPhoneLabel, whatsAppHref } from "../services/support";

type AnnouncementItem = {
  id: "delivery" | "genuine" | "orders" | "whatsapp" | "phone";
  text: string;
  icon: LucideIcon | "whatsapp";
  action?: { kind: "route" | "external"; href: string; newTab?: boolean };
};

const announcementItems: AnnouncementItem[] = [
  { id: "delivery", text: "Pan-India Delivery", icon: Truck },
  { id: "genuine", text: "Genuine & Branded Products", icon: ShieldCheck },
  { id: "orders", text: "Track Orders", icon: PackageCheck, action: { kind: "route", href: "/my-orders" } },
  { id: "whatsapp", text: "WhatsApp Support", icon: "whatsapp", action: { kind: "external", href: whatsAppHref(), newTab: true } },
  { id: "phone", text: supportPhoneLabel, icon: Phone, action: { kind: "external", href: supportPhoneHref } },
];
const mobileItems = announcementItems.filter(({ id }) => id === "delivery" || id === "genuine" || id === "orders" || id === "whatsapp");

function AnnouncementIcon({ item }: { item: AnnouncementItem }) {
  if (item.icon === "whatsapp") return <WhatsAppIcon size={16} />;
  const Icon = item.icon;
  return <Icon size={16} aria-hidden="true" />;
}

function AnnouncementContent({ item, decorative = false }: { item: AnnouncementItem; decorative?: boolean }) {
  const label = <><AnnouncementIcon item={item} />{item.text}</>;
  if (!item.action) return <span>{label}</span>;
  if (item.action.kind === "route") return <Link to={item.action.href} tabIndex={decorative ? -1 : undefined}>{label}</Link>;
  return <a href={item.action.href} tabIndex={decorative ? -1 : undefined} target={item.action.newTab ? "_blank" : undefined} rel={item.action.newTab ? "noopener noreferrer" : undefined}>{label}</a>;
}

export default function TopAnnouncementBar({ className = "" }: { className?: string }) {
  const [paused, setPaused] = useState(false);

  return (
    <div className={`service-announcement ${className}`} role="region" aria-label="CropRx service and support links">
      <div className="service-announcement-desktop">
        {announcementItems.map((item) => <AnnouncementContent key={item.id} item={item} />)}
      </div>
      <div className={`service-announcement-mobile${paused ? " is-paused" : ""}`}>
        <div className="service-announcement-viewport" aria-label="Rotating service messages">
          <div className="service-announcement-track" aria-live="off">
            {[...mobileItems, mobileItems[0]].map((item, position) => (
              <div className="service-announcement-slide" key={`${item.id}-${position}`} aria-hidden={position === mobileItems.length}>
                <AnnouncementContent item={item} decorative={position === mobileItems.length} />
              </div>
            ))}
          </div>
        </div>
        <button className="service-announcement-pause" type="button" aria-label={paused ? "Resume service announcements" : "Pause service announcements"} aria-pressed={paused} onClick={() => setPaused((value) => !value)}>
          {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
