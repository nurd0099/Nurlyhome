"use client";

import { useMemo, useState } from "react";
import type { DormFloor, DormMapBed } from "@/lib/data";
import type { Locale } from "@/lib/i18n";
import { submitBooking } from "@/app/actions-booking";
import Link from "next/link";

type Labels = {
  title: string;
  floor: string;
  room: string;
  place: string;
  available: string;
  reserved: string;
  occupied: string;
  closed: string;
  chooseFloor: string;
  chooseRoom: string;
  empty: string;
  login: string;
  request: string;
  payOnSite: string;
  kaspi: string;
  contact: string;
};
type RoomPosition = { x: number; y: number; width: number; height: number; capacity: number };
const floorPlan: RoomPosition[] = [
  { x: 28, y: 30, width: 125, height: 122, capacity: 4 },
  { x: 153, y: 30, width: 125, height: 122, capacity: 4 },
  { x: 422, y: 30, width: 125, height: 122, capacity: 4 },
  { x: 547, y: 30, width: 125, height: 122, capacity: 4 },
  { x: 28, y: 250, width: 125, height: 112, capacity: 6 },
  { x: 547, y: 250, width: 125, height: 112, capacity: 6 },
  { x: 28, y: 362, width: 192, height: 82, capacity: 6 },
  { x: 220, y: 362, width: 260, height: 82, capacity: 6 },
  { x: 480, y: 362, width: 192, height: 82, capacity: 6 },
];

export function DormFloorMap({ beds, floors: availableFloors, locale, labels, checkIn, checkOut, canRequest, sherterLayout = false }: { beds: DormMapBed[]; floors: DormFloor[]; locale: Locale; labels: Labels; checkIn: string; checkOut: string; canRequest: boolean; sherterLayout?: boolean }) {
  const floors = useMemo(() => {
    if (sherterLayout) return [1, 2, 3, 4].map((number) => ({ floor_id: `sherter-floor-${number}`, floor_number: number }));
    return [...new Map([...availableFloors, ...beds.map((bed) => ({ floor_id: bed.floor_id, floor_number: bed.floor_number }))].map((floor) => [floor.floor_number, floor])).values()].sort((a, b) => a.floor_number - b.floor_number);
  }, [sherterLayout, availableFloors, beds]);
  const [floorNumber, setFloorNumber] = useState(floors[0]?.floor_number || 1);
  const [roomId, setRoomId] = useState("");
  const rooms = useMemo(() => beds.filter((bed) => bed.floor_number === floorNumber), [beds, floorNumber]);
  const isSherterEmpty = sherterLayout && beds.length === 0;
  const diagramStatus = isSherterEmpty ? "available" as const : null;
  const roomOptions = useMemo(() => [...new Map(rooms.map((bed) => [bed.room_id, bed])).values()].sort((a, b) => a.room_number.localeCompare(b.room_number, locale, { numeric: true })), [rooms, locale]);
  const activeRoomId = roomOptions.some((room) => room.room_id === roomId) ? roomId : roomOptions[0]?.room_id || "";
  const selectedRoom = beds.filter((bed) => bed.room_id === activeRoomId).sort((a, b) => a.bed_number - b.bed_number);
  const currentFloorNumber = floorNumber;
  const isSelectedRoom = (index: number) => roomOptions[index]?.room_id === activeRoomId;
  const statusClass = (status: DormMapBed["bed_status"]) => status === "available" ? "floor-map-bed-available" : status === "reserved" ? "floor-map-bed-reserved" : status === "occupied" ? "floor-map-bed-occupied" : "floor-map-bed-closed";
  const statusLabel = (status: DormMapBed["bed_status"]) => status === "available" ? labels.available : status === "reserved" ? labels.reserved : status === "occupied" ? labels.occupied : labels.closed;
  const roomStatus = (index: number) => {
    const room = roomOptions[index];
    const roomBeds = room ? rooms.filter((bed) => bed.room_id === room.room_id) : [];
    if (!roomBeds.length) return "closed" as const;
    if (roomBeds.some((bed) => bed.bed_status === "available")) return "available" as const;
    if (roomBeds.some((bed) => bed.bed_status === "occupied")) return "occupied" as const;
    if (roomBeds.some((bed) => bed.bed_status === "reserved")) return "reserved" as const;
    return "closed" as const;
  };
  if (!beds.length && !sherterLayout) return <div className="empty floor-map-empty">{labels.empty}</div>;

  return (
    <section className="floor-map" aria-label={labels.title}>
      <h2>{labels.title}</h2>
      {floors.length > 0 && <div className="floor-map-controls">
        <div className="floor-map-floor-picker" role="group" aria-label={labels.chooseFloor}>
          {floors.map((floor) => <button type="button" className={floor.floor_number === floorNumber ? "primary-button" : "outline-button"} key={floor.floor_id} onClick={() => { setFloorNumber(floor.floor_number); setRoomId(""); }}>{labels.floor} {floor.floor_number}</button>)}
        </div>
        {beds.length > 0 && <label>{labels.room}<select value={activeRoomId} onChange={(event) => setRoomId(event.target.value)}>{roomOptions.map((room) => <option key={room.room_id} value={room.room_id}>{labels.room} {room.room_number}</option>)}</select></label>}
      </div>}
      {beds.length > 0 && <div className="floor-map-legend" aria-label={labels.title}>{(["available", "reserved", "occupied", "closed"] as const).map((status) => <span key={status}><i className={`floor-map-dot ${statusClass(status)}`} />{statusLabel(status)}</span>)}</div>}
      {sherterLayout ? <div className="floorplan-scroll"><svg className="floorplan-svg" viewBox="0 0 700 475" role="group" aria-label={`${labels.floor} ${currentFloorNumber ?? ""}`}>
        <rect x="12" y="12" width="676" height="448" rx="8" className="floorplan-outline" />
        <rect x="28" y="165" width="644" height="69" className="floorplan-corridor" />
        <path d="M350 30v135m0 69v210M28 234h644" className="floorplan-wall" />
        {floorPlan.map((position, index) => {
          const room = roomOptions[index];
          const status = beds.length ? roomStatus(index) : (diagramStatus || "closed");
          const selected = isSelectedRoom(index);
          const roomLabel = room ? `${labels.room} ${room.room_number}` : `${labels.room} ${index + 1}`;
          const bedCount = room ? rooms.filter((bed) => bed.room_id === room.room_id).length : 0;
          return <g key={room?.room_id || `room-${index}`} role={room ? "button" : undefined} tabIndex={room ? 0 : -1} aria-label={`${roomLabel}, ${bedCount}/${position.capacity}, ${statusLabel(status)}`} onClick={() => room && setRoomId(room.room_id)} onKeyDown={(event) => { if (room && (event.key === "Enter" || event.key === " ")) setRoomId(room.room_id); }} className={`floorplan-room floorplan-room-${status} ${selected ? "floorplan-room-selected" : ""} ${room ? "" : "floorplan-room-missing"}`}>
            <rect x={position.x} y={position.y} width={position.width} height={position.height} rx="5" />
            <text x={position.x + position.width / 2} y={position.y + position.height / 2 - 7} textAnchor="middle">{roomLabel}</text>
            <text x={position.x + position.width / 2} y={position.y + position.height / 2 + 17} textAnchor="middle">{beds.length ? `${bedCount}/${position.capacity} ${labels.place}` : `${position.capacity} ${labels.place}`}</text>
          </g>;
        })}
        <text x="350" y="205" textAnchor="middle" className="floorplan-corridor-label">{labels.floor} {currentFloorNumber ?? ""}</text>
      </svg></div> : <div className="floor-map-floor-picker" role="group" aria-label={labels.chooseRoom}>{roomOptions.map((room) => <button type="button" className={room.room_id === activeRoomId ? "primary-button" : "outline-button"} key={room.room_id} onClick={() => setRoomId(room.room_id)}>{labels.room} {room.room_number}</button>)}</div>}
      {selectedRoom[0]?.room_amenities?.length ? <p className="muted">{selectedRoom[0].room_amenities.join(" · ")}</p> : null}
      {activeRoomId && <div className="floor-map-beds">{selectedRoom.map((bed) => <article className={`floor-map-bed ${statusClass(bed.bed_status)}`} key={bed.bed_id} aria-label={`${labels.place} ${bed.bed_number}: ${statusLabel(bed.bed_status)}`}>
        <b>{labels.place} {bed.bed_number}</b><span>{statusLabel(bed.bed_status)}</span>
        {bed.bed_status === "available" && <><small>{Number(bed.semester_price).toLocaleString(locale === "en" ? "en-US" : "ru-RU")} ₸</small>{canRequest ? <form action={submitBooking}>
          <input type="hidden" name="locale" value={locale} /><input type="hidden" name="bedId" value={bed.bed_id} /><input type="hidden" name="checkIn" value={checkIn} /><input type="hidden" name="checkOut" value={checkOut} />
          <select name="paymentMethod" defaultValue="on_site" aria-label={labels.payOnSite}><option value="on_site">{labels.payOnSite}</option><option value="kaspi_remote">{labels.kaspi}</option></select>
          <input name="paymentContact" type="tel" required placeholder={labels.contact} aria-label={labels.contact} /><button className="primary-button" type="submit">{labels.request}</button>
        </form> : <Link className="outline-button" href={`/${locale}/auth/login`}>{labels.login}</Link>}</>}
      </article>)}</div>}
    </section>
  );
}
