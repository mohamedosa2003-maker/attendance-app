const STORAGE_KEY = "attendance_records_v1";
const STATUS_LABELS = {
  present: "حضور",
  leave: "إجازة",
  mission: "مأمورية",
  permission_morning: "اذن صباحي",
  permission_evening: "اذن مسائي",
};

let records = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
let visibleMonth = new Date();
visibleMonth.setDate(1);

const $ = (id) => document.getElementById(id);
const pad = (value) => String(value).padStart(2, "0");
const dateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function formatMonth(date) {
  return new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric" }).format(date);
}

function formatToday(date) {
  return new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(date);
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function getRecord(date) {
  return records[dateKey(date)];
}

function setStatusPill(record) {
  const pill = $("todayStatus");
  pill.className = "status-pill";
  if (!record) {
    pill.textContent = "لم يُسجل بعد";
    return;
  }
  const status = record.status || "present";
  pill.textContent = STATUS_LABELS[status] || "حضور";
  if (status === "present") pill.classList.add("present");
  else if (status === "leave") pill.classList.add("leave");
  else if (status === "mission") pill.classList.add("mission");
  else pill.classList.add("permission");
}

function renderCalendar() {
  $("monthTitle").textContent = formatMonth(visibleMonth);
  const grid = $("calendar");
  grid.innerHTML = "";

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const firstShown = new Date(year, month, 1 - startOffset);

  for (let i = 0; i < 42; i++) {
    const date = new Date(firstShown);
    date.setDate(firstShown.getDate() + i);
    const button = document.createElement("button");
    button.className = "day";
    button.textContent = date.getDate();
    button.type = "button";
    if (date.getMonth() !== month) button.classList.add("muted");
    if (dateKey(date) === dateKey(new Date())) button.classList.add("today");

    const record = getRecord(date);
    if (record?.status) button.classList.add(`status-${record.status}`);

    button.addEventListener("click", () => openSheet(date));
    grid.appendChild(button);
  }

  renderSummary();
}

function renderSummary() {
  const prefix = `${visibleMonth.getFullYear()}-${pad(visibleMonth.getMonth() + 1)}-`;
  const monthRecords = Object.entries(records).filter(([key]) => key.startsWith(prefix)).map(([, value]) => value);
  $("presentCount").textContent = monthRecords.filter((r) => r.status === "present" || !r.status).length;
  $("leaveCount").textContent = monthRecords.filter((r) => r.status === "leave").length;
  $("missionCount").textContent = monthRecords.filter((r) => r.status === "mission").length;
  $("permissionCount").textContent = monthRecords.filter((r) => r.status?.startsWith("permission")).length;
}

function renderToday() {
  const today = new Date();
  const record = getRecord(today);
  $("todayDate").textContent = formatToday(today);
  $("checkInTime").textContent = record?.checkIn || "--:--";
  $("checkOutTime").textContent = record?.checkOut || "--:--";
  setStatusPill(record);
  $("checkOutButton").disabled = !record?.checkIn;
  $("checkInButton").disabled = Boolean(record?.checkIn);
}

function openSheet(date = new Date()) {
  const record = getRecord(date);
  $("recordDate").value = dateKey(date);
  $("recordCheckIn").value = record?.checkIn || "";
  $("recordCheckOut").value = record?.checkOut || "";
  $("recordNote").value = record?.note || "";
  const status = record?.status || "present";
  const radio = document.querySelector(`input[name="status"][value="${status}"]`);
  if (radio) radio.checked = true;
  $("sheetBackdrop").hidden = false;
  $("sheetTitle").textContent = dateKey(date) === dateKey(new Date()) ? "سجل اليوم" : "إضافة سجل";
}

function closeSheet() {
  $("sheetBackdrop").hidden = true;
}

function saveSheet() {
  const key = $("recordDate").value;
  if (!key) return;
  const status = document.querySelector('input[name="status"]:checked')?.value || "present";
  records[key] = {
    status,
    checkIn: $("recordCheckIn").value,
    checkOut: $("recordCheckOut").value,
    note: $("recordNote").value.trim(),
  };
  saveRecords();
  closeSheet();
  renderCalendar();
  renderToday();
}

function registerClock(kind) {
  const now = new Date();
  const key = dateKey(now);
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const record = records[key] || { status: "present" };
  record.status = "present";
  record[kind] = time;
  records[key] = record;
  saveRecords();
  renderCalendar();
  renderToday();
}

$("prevMonth").addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});
$("nextMonth").addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});
$("todayButton").addEventListener("click", () => {
  visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  renderCalendar();
  openSheet(new Date());
});
$("addRecord").addEventListener("click", () => openSheet(new Date()));
$("closeSheet").addEventListener("click", closeSheet);
$("sheetBackdrop").addEventListener("click", (event) => {
  if (event.target === $("sheetBackdrop")) closeSheet();
});
$("saveRecord").addEventListener("click", saveSheet);
$("checkInButton").addEventListener("click", () => registerClock("checkIn"));
$("checkOutButton").addEventListener("click", () => registerClock("checkOut"));
$("historyButton").addEventListener("click", () => document.querySelector(".calendar-card").scrollIntoView({ behavior: "smooth" }));

renderCalendar();
renderToday();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}
