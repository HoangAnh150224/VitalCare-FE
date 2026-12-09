import { useEffect, useState } from "react";
import { useCustom } from "@refinedev/core";

import { API_URL } from "@/shared/api/constants";
import { formatQueueNumber } from "@/domains/appointment/types";
import type { CareTeamMember } from "@/domains/assignment/types";
import type { BoardVisit, RoomBoard } from "@/domains/exam-room/types";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";

/**
 * Which doctor a waiting visit goes to. Only the doctors in a room right now
 * are offered (the server refuses anybody else: nobody would call the
 * patient); a doctor already following the patient is listed first and marked.
 */
export function RouteDialog({
  visit,
  rooms,
  pending,
  onClose,
  onConfirm,
}: {
  visit: BoardVisit | null;
  rooms: RoomBoard["rooms"];
  pending: boolean;
  onClose: () => void;
  onConfirm: (employeeId: number, doctorName: string) => void;
}) {
  const { result } = useCustom<CareTeamMember[]>({
    url: `${API_URL}/customers/${visit?.customerId}/care-team`,
    method: "get",
    // A hint only: without it (no permission, a customer not yet a patient) the list is simply unmarked.
    errorNotification: false,
    queryOptions: { enabled: visit !== null, retry: false },
  });
  const following = new Set(
    (Array.isArray(result?.data) ? result.data : []).filter((row) => row.status === "active").map((row) => row.employeeId)
  );

  const options = rooms
    .filter((room) => room.doctor && room.status !== "paused")
    .map((room) => ({ room, doctor: room.doctor!, follows: following.has(room.doctor!.id) }))
    .sort((a, b) => Number(b.follows) - Number(a.follows));

  const [chosen, setChosen] = useState("");
  // A new patient starts with nobody chosen.
  useEffect(() => setChosen(""), [visit?.appointmentId]);
  const picked = options.find((option) => String(option.doctor.id) === chosen);

  return (
    <Dialog open={visit !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Điều phối {visit?.patientName} tới bác sĩ</DialogTitle>
          <DialogDescription>
            {visit ? `Số ${formatQueueNumber(visit.queueNumber)}. ` : ""}
            Bệnh nhân chờ riêng bác sĩ được chọn, vẫn theo thứ tự thanh toán phí khám. Chỉ chọn được bác sĩ đang ngồi phòng.
          </DialogDescription>
        </DialogHeader>
        {options.length === 0 ? (
          <p className="text-muted-foreground text-sm">Hiện không có bác sĩ nào đang ngồi phòng.</p>
        ) : (
          <RadioGroup value={chosen} onValueChange={setChosen} className="gap-2">
            {options.map(({ room, doctor, follows }) => (
              <Label key={doctor.id} className="flex items-start gap-2 rounded-md border p-2 font-normal">
                <RadioGroupItem value={String(doctor.id)} className="mt-0.5" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {doctor.fullName}
                    {follows && <Badge variant="success">Đang theo dõi bệnh nhân này</Badge>}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    Phòng {room.code}
                    {doctor.specialty ? ` · ${doctor.specialty}` : ""} · {room.waiting.length} người đang chờ
                  </span>
                </span>
              </Label>
            ))}
          </RadioGroup>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Không
          </Button>
          <Button disabled={!picked || pending} onClick={() => picked && onConfirm(picked.doctor.id, picked.doctor.fullName)}>
            {pending ? "Đang lưu…" : "Điều phối"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
