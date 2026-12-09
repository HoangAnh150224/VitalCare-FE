import { useCustomMutation, useNotification } from "@refinedev/core";

import { API_URL } from "@/shared/api/constants";
import { billingErrorNotification } from "@/domains/billing/messages";
import type { BoardVisit } from "@/domains/exam-room/types";

const JSON_HEADERS = { headers: { "Content-Type": "application/json" } };

/**
 * `POST /appointments/{id}/route`: the desk sends a waiting visit to one
 * doctor's line (`employeeId`), or back to the clinic's shared line (`null`).
 * The visit keeps its place: still called by when its fee was paid.
 */
export function useRouteVisit(onDone: () => void) {
  const { open } = useNotification();
  const { mutate, mutation } = useCustomMutation();
  const route = (visit: BoardVisit, employeeId: number | null, doctorName?: string) =>
    mutate(
      {
        url: `${API_URL}/appointments/${visit.appointmentId}/route`,
        method: "post",
        values: { employeeId },
        config: JSON_HEADERS,
        successNotification: false,
        errorNotification: billingErrorNotification,
      },
      {
        onSuccess: () =>
          open?.({
            type: "success",
            message: employeeId
              ? `Đã điều phối ${visit.patientName} tới ${doctorName ?? "bác sĩ đã chọn"}.`
              : `Đã đưa ${visit.patientName} về hàng chờ chung.`,
          }),
        // Refused or not, the board may be a poll behind: show what is true now.
        onSettled: onDone,
      }
    );
  return { route, pending: mutation.isPending };
}
