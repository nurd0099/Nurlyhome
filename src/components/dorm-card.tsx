"use client";

import Link from "next/link";
import { Heart, MapPin, Star } from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";
import type { Dorm } from "@/lib/dorms";
import type { Locale } from "@/lib/i18n";
import { dictionaries } from "@/lib/i18n";

export function DormCard({ dorm, locale, dates }: { dorm: Dorm; locale: Locale; dates?: { from?: string; to?: string } }) {
  const t = dictionaries[locale];
  const search = new URLSearchParams();
  if (dates?.from) search.set("from", dates.from);
  if (dates?.to) search.set("to", dates.to);
  const detailHref = `/${locale}/dorms/${dorm.id}${search.size ? `?${search.toString()}` : ""}`;
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("nurlyhome-saved") || "[]") as string[];
      setSaved(Array.isArray(ids) && ids.includes(dorm.id));
    } catch {
      setSaved(false);
    }
  }, [dorm.id]);

  function toggleSaved(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    try {
      const stored = JSON.parse(localStorage.getItem("nurlyhome-saved") || "[]");
      const ids = Array.isArray(stored) ? stored as string[] : [];
      const next = ids.includes(dorm.id) ? ids.filter((id) => id !== dorm.id) : [...ids, dorm.id];
      localStorage.setItem("nurlyhome-saved", JSON.stringify(next));
      setSaved(!saved);
    } catch {
      setSaved(false);
    }
  }

  const demo = dorm.id.startsWith("sample-");

  return (
    <article className="dorm-card">
      <div className="dorm-photo" style={{ backgroundImage: dorm.image ? `url('${dorm.image}')` : "linear-gradient(135deg,#dbe8db,#edf0e8)" }}>
        <Link className="photo-link" href={detailHref} aria-label={`${dorm.name} details`} />
        <span className="badge">{demo ? t.example : (locale === "ru" ? "Проверено" : locale === "kk" ? "Тексерілген" : "Verified")}</span>
        <button className="favorite" aria-label={saved ? "Remove from saved" : "Save listing"} aria-pressed={saved} onClick={toggleSaved}><Heart size={17} fill={saved ? "currentColor" : "none"} /></button>
      </div>
      <div className="dorm-info">
        <div className="dorm-title">
          <div>
            <h3><Link href={detailHref}>{dorm.name}</Link></h3>
            <div className="dorm-meta"><MapPin size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> {dorm.city} · {dorm.distance} km</div>
          </div>
          {dorm.rating > 0 && <span className="rating"><Star size={14} fill="currentColor" style={{ display: "inline", verticalAlign: "-2px" }} /> {dorm.rating.toFixed(1)}{dorm.reviewCount ? <small className="muted"> ({dorm.reviewCount.toLocaleString(locale === "en" ? "en-US" : "ru-RU")} {t.reviewCount})</small> : null}</span>}
        </div>
        <div className="amenity-row">{dorm.amenities.slice(0, 3).map((amenity) => <span className="amenity" key={amenity}>{amenity}</span>)}</div>
        <div className="dorm-title">
          <span className="price">{dorm.price.toLocaleString(locale === "en" ? "en-US" : "ru-RU")} ₸ <span>{t.semester}</span></span>
          {dorm.beds > 0 && <span className="muted" style={{ fontSize: 12 }}>{dorm.beds} {t.beds}</span>}
        </div>
        <div className="payment-method">{dorm.paymentMethod === "kaspi_remote" ? <span className="kaspi">📱 Kaspi</span> : <span className="on-site">📍 On-site</span>}</div>
      </div>
    </article>
  );
}
