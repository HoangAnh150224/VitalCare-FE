import { useEffect, useRef } from "react";
import { useCustom } from "@refinedev/core";

import { API_URL } from "@/shared/api/constants";
import { customResult } from "@/shared/hooks/use-custom-result";
import type { Appointment } from "@/domains/appointment/types";
import type { CareTeamMember } from "@/domains/assignment/types";
import type { RoomBoard } from "@/domains/exam-room/types";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

/** The select's value for "no doctor": the clinic's shared line. */
export const SHARED_LINE = "shared";

/**
 * Whose line the visit joins, chosen in the check-in itself. A visit whose fee
 * is already paid joins a line the moment it is checked in, and a free room
 * would call the patient before the desk could say whose they are; so the
 * doctor goes with the check-in, not after it.
 *
 * Only the doctors in a room right now are offered (the server refuses anybody
 * else). A doctor who follows the patient is listed first, marked, and chosen
 * to begin with; the desk can still pick the shared line.
 */
export function CheckInDoctor({
  appointment,
  value,
  onChange,
}: {
  appointment: Appointment;
  value: string;
  onChange: (value: string) => void;
}) {
  const { result: boardResult } = useCustom<RoomBoard>({
    url: `${API_URL}/exam_rooms/board?clinicId=${appointment.clinic.id}`,
    method: "get",
    // A convenience: without the board (no permission) the check-in still goes to the shared line.
    errorNotification: false,
    queryOptions: { retry: false },
  });
  const board = customResult(boardResult?.data, "rooms");

  const { result: team } = useCustom<CareTeamMember[]>({
    url: `${API_URL}/customers/${appointment.customer.id}/care-team`,
    method: "get",
    errorNotification: false,
    queryOptions: { retry: false },
  });
  const following = new Set(
    (Array.isArray(team?.data) ? team.data : []).filter((row) => row.status === "active").map((row) => row.employeeId)
  );

  const options = (board?.rooms ?? [])
    .filter((room) => room.doctor && room.status !== "paused")
    .map((room) => ({ room, doctor: room.doctor!, follows: following.has(room.doctor!.id) }))
    .sort((a, b) => Number(b.follows) - Number(a.follows));

  // Once, when both lists are in: the doctor who follows this patient is the suggestion.
  const suggested = useRef(false);
  const followed = options.find((option) => option.follows);
  useEffect(() => {
    if (suggested.current || !followed) return;
    suggested.current = true;
    if (value === SHARED_LINE) onChange(String(followed.doctor.id));
    // Only the arrival of the suggestion matters; a later choice by the desk is theirs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followed?.doctor.id]);

  if (options.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="check-in-doctor">Vào hàng chờ của</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="check-in-doctor" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SHARED_LINE}>Hàng chờ chung (phòng nào trống thì gọi)</SelectItem>
          {options.map(({ room, doctor, follows }) => (
            <SelectItem key={doctor.id} value={String(doctor.id)}>
              {doctor.fullName} · phòng {room.code} · {room.waiting.length} người chờ
              {follows ? " · đang theo dõi bệnh nhân này" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-muted-foreground text-xs">
        Chọn bác sĩ thì bệnh nhân chỉ chờ bác sĩ đó, vẫn theo thứ tự thanh toán phí khám.
      </p>
    </div>
  );
}
