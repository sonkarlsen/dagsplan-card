export {
  mdiPlus, mdiCheck, mdiChevronDown, mdiMinusCircleOutline, mdiChevronLeft, mdiChevronRight, mdiCalendarMonthOutline, mdiCalendarTodayOutline, mdiCalendarWeekOutline, mdiFormatListChecks, mdiClockOutline,
  mdiMapMarkerOutline, mdiClose, mdiPencilOutline, mdiTrashCanOutline, mdiRepeat, mdiTextLong, mdiCalendarBlankOutline,
  mdiAlertCircleOutline, mdiArrowTopRight, mdiArrowUp, mdiArrowDown, mdiHistory, mdiCalendarClockOutline, mdiEyeOffOutline, mdiMagnify, mdiAccountGroupOutline, mdiAccountOutline, mdiTuneVariant, mdiCheckboxMarkedCircleOutline,
} from "@mdi/js";
import { html } from "lit";
export const svg = (path, cls = "") => html`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d=${path}></path></svg>`;
