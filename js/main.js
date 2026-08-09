(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const header = $("[data-header]");
  const menuButton = $(".menu-toggle");
  const nav = $("#site-nav");

  const closeMenu = () => {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Открыть меню");
    header.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  };

  menuButton.addEventListener("click", () => {
    const opening = menuButton.getAttribute("aria-expanded") !== "true";
    menuButton.setAttribute("aria-expanded", String(opening));
    menuButton.setAttribute("aria-label", opening ? "Закрыть меню" : "Открыть меню");
    header.classList.toggle("is-open", opening);
    document.body.classList.toggle("menu-open", opening);
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMenu();
  });

  const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 28);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const revealItems = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6%" });

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  const weddingDate = new Date("2026-08-24T15:30:00+03:00");
  const countdown = $("[data-countdown]");
  const units = {
    days: $("[data-days]", countdown),
    hours: $("[data-hours]", countdown),
    minutes: $("[data-minutes]", countdown),
    seconds: $("[data-seconds]", countdown)
  };

  const pad = (value) => String(value).padStart(2, "0");
  const updateCountdown = () => {
    const difference = Math.max(0, weddingDate.getTime() - Date.now());
    units.days.textContent = pad(Math.floor(difference / 86400000));
    units.hours.textContent = pad(Math.floor((difference / 3600000) % 24));
    units.minutes.textContent = pad(Math.floor((difference / 60000) % 60));
    units.seconds.textContent = pad(Math.floor((difference / 1000) % 60));
  };

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const route = $("[data-route]");
  const routePath = $("[data-route-path]");
  if (route && routePath && !reduceMotion) {
    const pathLength = routePath.getTotalLength();
    routePath.style.strokeDasharray = `${pathLength}`;
    routePath.style.strokeDashoffset = `${pathLength}`;

    const drawRoute = () => {
      const rect = route.getBoundingClientRect();
      const start = window.innerHeight * 0.72;
      const progress = Math.min(1, Math.max(0, (start - rect.top) / (rect.height + start * 0.34)));
      routePath.style.strokeDashoffset = `${pathLength * (1 - progress)}`;
    };

    drawRoute();
    window.addEventListener("scroll", drawRoute, { passive: true });
    window.addEventListener("resize", drawRoute);
  }

  const formatIcsDate = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  $("[data-calendar]").addEventListener("click", () => {
    const endDate = new Date("2026-08-24T22:30:00+03:00");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding invitation demo//RU",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `DTSTART:${formatIcsDate(weddingDate)}`,
      `DTEND:${formatIcsDate(endDate)}`,
      "SUMMARY:Свадьба Саши и Леры",
      "LOCATION:Усадьба Архангельское\, Московская область",
      "DESCRIPTION:Сбор гостей в 15:30. Демонстрационное приглашение.",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wedding-24-08-2026.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  const form = $("[data-rsvp-form]");
  const success = $("[data-form-success]");
  const successCopy = $("[data-success-copy]");
  const attendanceInputs = $$('input[name="attendance"]', form);
  const guestsField = $("[data-guests-field]");
  const foodField = $("[data-food-field]");

  const showError = (key, message) => {
    const error = $(`[data-error-for="${key}"]`, form);
    if (error) error.textContent = message;
  };

  const clearErrors = () => {
    $$(".field__error", form).forEach((error) => { error.textContent = ""; });
    $$("[aria-invalid]", form).forEach((field) => field.removeAttribute("aria-invalid"));
  };

  const updateAttendanceFields = () => {
    const selected = $('input[name="attendance"]:checked', form)?.value;
    const notComing = selected === "no";
    guestsField.hidden = notComing;
    foodField.hidden = notComing;
    $("#guest-count").disabled = notComing;
    $("#food-notes").disabled = notComing;
  };

  attendanceInputs.forEach((input) => input.addEventListener("change", updateAttendanceFields));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();

    const name = $("#guest-name");
    const attendance = $('input[name="attendance"]:checked', form);
    const consent = $('input[name="consent"]', form);
    let valid = true;

    if (name.value.trim().length < 2) {
      name.setAttribute("aria-invalid", "true");
      showError("guest-name", "Напишите, как к вам обращаться");
      valid = false;
    }

    if (!attendance) {
      showError("attendance", "Выберите один вариант");
      valid = false;
    }

    if (!consent.checked) {
      showError("consent", "Нужно подтвердить согласие");
      valid = false;
    }

    if (!valid) {
      $("[aria-invalid='true']", form)?.focus();
      return;
    }

    successCopy.textContent = attendance.value === "yes"
      ? `Спасибо, ${name.value.trim()}! Будем ждать встречи в саду.`
      : `Спасибо, ${name.value.trim()}, что дали знать. Будем мысленно рядом.`;
    form.hidden = true;
    success.hidden = false;
    success.focus();
  });

  $("[data-form-reset]").addEventListener("click", () => {
    success.hidden = true;
    form.hidden = false;
    $("#guest-name").focus();
  });

  const finishLoading = () => window.setTimeout(() => document.body.classList.remove("is-loading"), 320);
  if (document.readyState === "complete") finishLoading();
  else window.addEventListener("load", finishLoading, { once: true });
})();
