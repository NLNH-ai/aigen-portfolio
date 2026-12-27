const previewDays = [
  { day: 13, illumination: 57, waxing: true },
  { day: 14, illumination: 66, waxing: true },
  { day: 15, illumination: 75, waxing: true },
  { day: 16, illumination: 83, waxing: true },
  { day: 17, illumination: 92, waxing: true },
  { day: 18, illumination: 100, waxing: true },
  { day: 19, illumination: 94, waxing: false },
];

const notificationOptions = [
  { id: "full", icon: "◕", title: "보름달", subtitle: "3일 전, 1일 전, 보름 시각" },
  { id: "new", icon: "○", title: "삭", subtitle: "별을 보기 좋은 달빛 적은 밤" },
  { id: "quarter", icon: "◐", title: "상현 · 하현", subtitle: "반달이 되는 시각" },
  { id: "rise", icon: "↑", title: "월출", subtitle: "달이 뜨기 1시간 전" },
];

const calendarDays = Array.from({ length: 31 }, (_, index) => {
  const day = index + 1;
  const distanceFromFull = Math.abs(18 - day);
  const illumination = Math.max(4, Math.round(100 - distanceFromFull * 8.6));
  return {
    day,
    illumination,
    waxing: day <= 18,
    phase: phaseName(illumination, day <= 18),
  };
});

const screenHints = {
  today: "오늘달 화면입니다. 아래 달력 탭을 눌러보세요.",
  calendar: "날짜를 누르면 선택한 날의 달 정보가 바뀝니다.",
  notifications: "스위치를 눌러 원하는 달 알림만 선택해보세요.",
};

let activeTab = "today";
let toastTimer;

function phaseName(illumination, waxing) {
  if (illumination >= 97) return "보름달";
  if (illumination <= 5) return "삭";
  if (illumination >= 45 && illumination <= 55) return waxing ? "상현달" : "하현달";
  return waxing ? "보름달로 차오르는 중" : "반달로 기우는 중";
}

function glyphStyle(illumination, waxing) {
  return `--phase:${Math.max(6, illumination)}%;--direction:${waxing ? -1 : 1}`;
}

function renderPreview() {
  const host = document.querySelector("#today-preview");
  host.innerHTML = previewDays
    .map(
      (item) => `
        <div class="preview-cell ${item.day === 13 ? "is-today" : ""}">
          <b>${item.day}</b>
          <span class="moon-glyph" style="${glyphStyle(item.illumination, item.waxing)}" aria-hidden="true"></span>
          <span>${item.illumination}%</span>
        </div>
      `,
    )
    .join("");
}

function renderCalendar() {
  const host = document.querySelector("#calendar-grid");
  const leadingBlanks = 5;
  const blanks = Array.from({ length: leadingBlanks }, () => "<span></span>").join("");

  host.innerHTML =
    blanks +
    calendarDays
      .map(
        (item) => `
          <button
            class="calendar-day ${item.day === 13 ? "is-selected" : ""}"
            type="button"
            data-calendar-day="${item.day}"
            aria-label="8월 ${item.day}일, 밝기 ${item.illumination}%"
          >
            <b>${item.day}</b>
            <span class="moon-glyph" style="${glyphStyle(item.illumination, item.waxing)}" aria-hidden="true"></span>
            <small>${item.illumination}%</small>
          </button>
        `,
      )
      .join("");
}

function renderNotifications() {
  const host = document.querySelector("#notification-list");
  host.innerHTML = notificationOptions
    .map(
      (item) => `
        <div class="notification-row" data-notification-row="${item.id}">
          <span class="notification-icon" aria-hidden="true">${item.icon}</span>
          <div class="notification-copy">
            <h4>${item.title}</h4>
            <p>${item.subtitle}</p>
          </div>
          <button
            class="switch"
            type="button"
            role="switch"
            aria-label="${item.title} 알림"
            aria-checked="false"
            data-notification="${item.id}"
          ></button>
        </div>
      `,
    )
    .join("");
}

function selectTab(tabName) {
  if (!screenHints[tabName]) return;
  activeTab = tabName;

  document.querySelectorAll("[data-screen]").forEach((screen) => {
    const isActive = screen.dataset.screen === tabName;
    screen.hidden = !isActive;
    screen.classList.toggle("is-active", isActive);
    if (isActive) {
      screen.classList.remove("is-entering");
      requestAnimationFrame(() => screen.classList.add("is-entering"));
      screen.scrollTop = 0;
    }
  });

  document.querySelectorAll("[data-tab]").forEach((button) => {
    const isSelected = button.dataset.tab === tabName;
    button.classList.toggle("is-selected", isSelected);
    if (isSelected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });

  document.querySelector("#interaction-hint").textContent = screenHints[tabName];
}

function selectCalendarDay(day) {
  const item = calendarDays.find((entry) => entry.day === day);
  if (!item) return;

  document.querySelectorAll("[data-calendar-day]").forEach((button) => {
    button.classList.toggle("is-selected", Number(button.dataset.calendarDay) === day);
  });

  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "long" }).format(
    new Date(2026, 7, day),
  );
  document.querySelector("#selected-date").textContent = `8월 ${day}일 ${weekday}`;
  document.querySelector("#selected-phase").textContent = item.phase;
  document.querySelector("#selected-details").textContent = `밝기 ${item.illumination}% · 월출 ${riseTime(day)}`;
  document
    .querySelector("#selected-glyph")
    .setAttribute("style", glyphStyle(item.illumination, item.waxing));
}

function riseTime(day) {
  const hour = (12 + Math.floor((day - 13) * 0.8) + 24) % 24;
  const minute = String((2 + (day - 13) * 7 + 60) % 60).padStart(2, "0");
  return `${String(hour).padStart(2, "0")}:${minute}`;
}

function toggleNotification(button) {
  const enabled = button.getAttribute("aria-checked") !== "true";
  button.setAttribute("aria-checked", String(enabled));
  button.closest(".notification-row").classList.toggle("is-on", enabled);

  const enabledCount = document.querySelectorAll('.switch[aria-checked="true"]').length;
  document.querySelector("#alert-count").textContent = String(enabledCount);
  document.querySelector("#alert-state").textContent = enabledCount ? "예약됨" : "꺼짐";

  const name = notificationOptions.find((item) => item.id === button.dataset.notification)?.title;
  showToast(`${name} 알림이 ${enabled ? "켜졌습니다" : "꺼졌습니다"}.`);
}

function showToast(message) {
  const toast = document.querySelector(".toast");
  toast.textContent = message;
  toast.setAttribute("aria-hidden", "false");
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
    toast.setAttribute("aria-hidden", "true");
  }, 1900);
}

document.addEventListener("click", (event) => {
  const tabButton = event.target.closest("[data-tab]");
  if (tabButton) {
    selectTab(tabButton.dataset.tab);
    return;
  }

  const tabTarget = event.target.closest("[data-tab-target]");
  if (tabTarget) {
    selectTab(tabTarget.dataset.tabTarget);
    return;
  }

  const dayButton = event.target.closest("[data-calendar-day]");
  if (dayButton) {
    selectCalendarDay(Number(dayButton.dataset.calendarDay));
    return;
  }

  const switchButton = event.target.closest("[data-notification]");
  if (switchButton) {
    toggleNotification(switchButton);
    return;
  }

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const action = actionButton.dataset.action;
  if (action === "location") showToast("현재 위치 기준으로 계산하고 있습니다.");
  if (action === "settings") showToast("실제 앱에서는 위치와 달력 시작 요일을 설정할 수 있습니다.");
  if (action === "add-reminder") {
    selectTab("notifications");
    showToast("알림 화면에서 원하는 항목을 켜보세요.");
  }
});

renderPreview();
renderCalendar();
renderNotifications();
selectCalendarDay(13);
