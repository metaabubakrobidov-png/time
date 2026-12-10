/* =========================================================
   TIME PRO — WORLD CLOCK, STOPWATCH, TIMER, ALARM & SETTINGS
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "time_pro_state_v1";
    const PRIMARY_TZ = "Asia/Tashkent";

    const WORLD_CITIES = [
        { name: "Toshkent", tz: "Asia/Tashkent", offsetLabel: "UTC+5" },
        { name: "London", tz: "Europe/London", offsetLabel: "GMT/BST" },
        { name: "New York", tz: "America/New_York", offsetLabel: "EST/EDT" },
        { name: "Dubai", tz: "Asia/Dubai", offsetLabel: "UTC+4" },
        { name: "Tokyo", tz: "Asia/Tokyo", offsetLabel: "JST" },
        { name: "Seoul", tz: "Asia/Seoul", offsetLabel: "KST" },
        { name: "Istanbul", tz: "Europe/Istanbul", offsetLabel: "TRT" },
        { name: "Moscow", tz: "Europe/Moscow", offsetLabel: "MSK" },
        { name: "Paris", tz: "Europe/Paris", offsetLabel: "CET/CEST" },
        { name: "Beijing", tz: "Asia/Shanghai", offsetLabel: "CST" }
    ];

    const DEFAULT_STATE = {
        timeFormat: "24",      // "12" | "24"
        theme: "dark",           // "dark" | "light"
        bgTone: "obsidian",      // "obsidian" | "midnight" | "ivory"
        clockStyle: "glass",     // "glass" | "minimal" | "neon-gold"
        volume: 70,              // 0 - 100
        alarms: []               // { id, time: "HH:MM", label, enabled, lastTriggeredDate }
    };

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return structuredClone(DEFAULT_STATE);
            const parsed = JSON.parse(raw);
            return {
                ...structuredClone(DEFAULT_STATE),
                ...parsed,
                alarms: Array.isArray(parsed.alarms) ? parsed.alarms : []
            };
        } catch {
            return structuredClone(DEFAULT_STATE);
        }
    }

    let state = loadState();

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Ignore storage quota errors in restricted modes
        }
    }

    // =========================================================
    // INTRO OVERLAY
    // =========================================================
    const introOverlay = document.getElementById("introOverlay");
    setTimeout(() => {
        introOverlay.classList.add("fade-out");
    }, 950);

    // =========================================================
    // NAVIGATION & MOBILE MENU
    // =========================================================
    const navMenu = document.getElementById("navMenu");
    const hamburgerBtn = document.getElementById("hamburgerBtn");
    const navLinks = document.querySelectorAll(".nav-link");

    hamburgerBtn.addEventListener("click", () => {
        navMenu.classList.toggle("open");
    });

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            navMenu.classList.remove("open");
        });
    });

    const sections = document.querySelectorAll("main section[id]");
    window.addEventListener("scroll", () => {
        let activeId = "home";
        sections.forEach(sec => {
            const top = sec.offsetTop - 130;
            if (window.scrollY >= top) {
                activeId = sec.id;
            }
        });
        navLinks.forEach(link => {
            link.classList.toggle("active", link.dataset.section === activeId);
        });
    });

    // =========================================================
    // WEB AUDIO API SOUND ENGINE (NO EXTERNAL AUDIO NEEDED)
    // =========================================================
    let audioCtx = null;
    let alertInterval = null;

    function getAudioContext() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playBeep(freq = 880, duration = 0.25) {
        const ctx = getAudioContext();
        if (!ctx) return;

        const gainValue = Math.max(0.001, (state.volume / 100) * 0.4);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + duration + 0.02);
    }

    const alertModal = document.getElementById("alertModal");
    const alertModalTitle = document.getElementById("alertModalTitle");
    const alertModalMessage = document.getElementById("alertModalMessage");
    const dismissAlertBtn = document.getElementById("dismissAlertBtn");

    function triggerAlarmModal(title, message) {
        alertModalTitle.textContent = title;
        alertModalMessage.textContent = message;
        alertModal.classList.add("open");

        if (alertInterval) clearInterval(alertInterval);
        playBeep(920, 0.28);
        let toggle = false;
        alertInterval = setInterval(() => {
            playBeep(toggle ? 920 : 1140, 0.25);
            toggle = !toggle;
        }, 650);
    }

    function stopAlarmModal() {
        alertModal.classList.remove("open");
        if (alertInterval) {
            clearInterval(alertInterval);
            alertInterval = null;
        }
    }

    dismissAlertBtn.addEventListener("click", stopAlarmModal);

    // =========================================================
    // APPLY & SYNC SETTINGS (THEME, BG, STYLE, FORMAT, VOLUME)
    // =========================================================
    const formatBadge = document.getElementById("formatBadge");
    const currentFormatLabel = document.getElementById("currentFormatLabel");
    const currentStyleLabel = document.getElementById("currentStyleLabel");
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const volumeSlider = document.getElementById("volumeSlider");
    const volumeValueLabel = document.getElementById("volumeValueLabel");

    const STYLE_LABELS = {
        glass: "Glass Luxury",
        minimal: "Minimal Frame",
        "neon-gold": "Royal Gold Border"
    };

    function applyAllSettings() {
        document.documentElement.setAttribute("data-theme", state.theme);
        document.documentElement.setAttribute("data-bg", state.bgTone);
        document.documentElement.setAttribute("data-clock-style", state.clockStyle);

        themeToggleBtn.innerHTML = state.theme === "dark"
            ? '<i class="fa-solid fa-sun"></i>'
            : '<i class="fa-solid fa-moon"></i>';

        formatBadge.textContent = state.timeFormat === "12" ? "12H" : "24H";
        currentFormatLabel.textContent = state.timeFormat === "12" ? "12-soatlik" : "24-soatlik";
        currentStyleLabel.textContent = STYLE_LABELS[state.clockStyle] || "Glass Luxury";

        document.querySelectorAll("[data-format-choice]").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.formatChoice === state.timeFormat);
        });

        document.querySelectorAll(".choice-btn").forEach(btn => {
            const key = btn.dataset.setting;
            const val = btn.dataset.value;
            btn.classList.toggle("active", state[key] === val);
        });

        volumeSlider.value = state.volume;
        volumeValueLabel.textContent = `${state.volume}%`;

        saveState();
    }

    function setTimeFormat(fmt) {
        state.timeFormat = fmt === "12" ? "12" : "24";
        applyAllSettings();
    }

    document.getElementById("formatToggleBtn").addEventListener("click", () => {
        setTimeFormat(state.timeFormat === "24" ? "12" : "24");
    });

    document.querySelectorAll("[data-format-choice]").forEach(btn => {
        btn.addEventListener("click", () => setTimeFormat(btn.dataset.formatChoice));
    });

    themeToggleBtn.addEventListener("click", () => {
        state.theme = state.theme === "dark" ? "light" : "dark";
        applyAllSettings();
    });

    document.querySelectorAll(".choice-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.setting;
            const val = btn.dataset.value;
            if (key && val) {
                state[key] = val;
                applyAllSettings();
            }
        });
    });

    volumeSlider.addEventListener("input", e => {
        state.volume = Number(e.target.value);
        volumeValueLabel.textContent = `${state.volume}%`;
        saveState();
    });

    document.getElementById("testSoundBtn").addEventListener("click", () => {
        playBeep(980, 0.35);
    });

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    }

    document.getElementById("fullscreenBtn").addEventListener("click", toggleFullscreen);
    document.getElementById("settingsFullscreenBtn").addEventListener("click", toggleFullscreen);

    document.getElementById("resetSettingsBtn").addEventListener("click", () => {
        const currentAlarms = state.alarms;
        state = structuredClone(DEFAULT_STATE);
        state.alarms = currentAlarms;
        applyAllSettings();
    });

    // =========================================================
    // BUILD ANALOG NUMERALS (1 - 12)
    // =========================================================
    const dialNumerals = document.getElementById("dialNumerals");
    (function buildAnalogNumerals() {
        const radius = 104;
        for (let num = 1; num <= 12; num++) {
            const angleRad = ((num * 30) - 90) * (Math.PI / 180);
            const x = Math.cos(angleRad) * radius;
            const y = Math.sin(angleRad) * radius;
            const el = document.createElement("span");
            el.className = "dial-num";
            el.textContent = String(num);
            el.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px))`;
            dialNumerals.appendChild(el);
        }
    })();

    // =========================================================
    // BUILD WORLD CLOCK CARDS (10 CITIES)
    // =========================================================
    const worldClockGrid = document.getElementById("worldClockGrid");
    (function buildWorldCards() {
        worldClockGrid.innerHTML = WORLD_CITIES.map((city, idx) => `
            <div class="world-card">
                <div class="world-card-top">
                    <span class="world-city">${city.name}</span>
                    <span class="world-offset">${city.offsetLabel}</span>
                </div>
                <div class="world-time" id="worldTime-${idx}">--:--:--</div>
                <div class="world-date" id="worldDate-${idx}">---</div>
            </div>
        `).join("");
    })();

    // =========================================================
    // REAL-TIME CLOCK ENGINE (PRIMARY TASHKENT + ANALOG + WORLD)
    // =========================================================
    const hoursUnit = document.getElementById("hoursUnit");
    const minutesUnit = document.getElementById("minutesUnit");
    const secondsUnit = document.getElementById("secondsUnit");
    const ampmBadge = document.getElementById("ampmBadge");
    const dateDisplay = document.getElementById("dateDisplay");

    const hourHand = document.getElementById("hourHand");
    const minuteHand = document.getElementById("minuteHand");
    const secondHand = document.getElementById("secondHand");

    const pad2 = n => String(n).padStart(2, "0");

    function getZonedParts(date, timeZone) {
        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone,
            hour12: false,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        }).formatToParts(date);

        const map = {};
        for (const p of parts) {
            if (p.type !== "literal") map[p.type] = Number(p.value);
        }
        return map;
    }

    function formatClockString(hour24, minute, second, is12Hour) {
        if (!is12Hour) {
            return { text: `${pad2(hour24)}:${pad2(minute)}:${pad2(second)}`, ampm: "" };
        }
        const period = hour24 >= 12 ? "PM" : "AM";
        const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
        return { text: `${pad2(h12)}:${pad2(minute)}:${pad2(second)}`, ampm: period };
    }

    let prevSecStr = "";

    function updateClocks() {
        const now = new Date();

        // 1. Primary Clock (Asia/Tashkent)
        const tParts = getZonedParts(now, PRIMARY_TZ);
        const is12 = state.timeFormat === "12";
        let displayH = tParts.hour;
        let period = "";

        if (is12) {
            period = tParts.hour >= 12 ? "PM" : "AM";
            displayH = tParts.hour % 12 === 0 ? 12 : tParts.hour % 12;
        }

        const hStr = pad2(displayH);
        const mStr = pad2(tParts.minute);
        const sStr = pad2(tParts.second);

        if (hoursUnit.textContent !== hStr) hoursUnit.textContent = hStr;
        if (minutesUnit.textContent !== mStr) minutesUnit.textContent = mStr;
        if (sStr !== prevSecStr) {
            secondsUnit.textContent = sStr;
            secondsUnit.classList.add("tick-pop");
            setTimeout(() => secondsUnit.classList.remove("tick-pop"), 160);
            prevSecStr = sStr;
        }
        ampmBadge.textContent = is12 ? period : "";

        dateDisplay.textContent = new Intl.DateTimeFormat("uz-UZ", {
            timeZone: PRIMARY_TZ,
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        }).format(now);

        // 2. Analog Clock Hands (using Tashkent time)
        const secDeg = tParts.second * 6;
        const minDeg = tParts.minute * 6 + tParts.second * 0.1;
        const hourDeg = ((tParts.hour % 12) + tParts.minute / 60 + tParts.second / 3600) * 30;

        secondHand.style.transform = `translateX(-50%) rotate(${secDeg}deg)`;
        minuteHand.style.transform = `translateX(-50%) rotate(${minDeg}deg)`;
        hourHand.style.transform = `translateX(-50%) rotate(${hourDeg}deg)`;

        // 3. World Clocks (10 Cities)
        WORLD_CITIES.forEach((city, idx) => {
            const cParts = getZonedParts(now, city.tz);
            const formatted = formatClockString(cParts.hour, cParts.minute, cParts.second, is12);
            const timeEl = document.getElementById(`worldTime-${idx}`);
            const dateEl = document.getElementById(`worldDate-${idx}`);

            if (timeEl) {
                timeEl.textContent = formatted.ampm ? `${formatted.text} ${formatted.ampm}` : formatted.text;
            }
            if (dateEl) {
                dateEl.textContent = new Intl.DateTimeFormat("en-US", {
                    timeZone: city.tz,
                    weekday: "short",
                    month: "short",
                    day: "numeric"
                }).format(now);
            }
        });

        // 4. Check Active Alarms (HH:MM in Tashkent time)
        const hhmm = `${pad2(tParts.hour)}:${pad2(tParts.minute)}`;
        const dateStamp = `${tParts.year}-${pad2(tParts.month)}-${pad2(tParts.day)}`;
        let alarmsChanged = false;

        state.alarms.forEach(alarm => {
            if (alarm.enabled && alarm.time === hhmm && alarm.lastTriggeredDate !== dateStamp) {
                alarm.lastTriggeredDate = dateStamp;
                alarmsChanged = true;
                triggerAlarmModal(
                    `Budilnik: ${alarm.time}`,
                    alarm.label || "Belgilangan budilnik vaqti keldi!"
                );
            }
        });

        if (alarmsChanged) saveState();
    }

    updateClocks();
    setInterval(updateClocks, 250);

    // =========================================================
    // STOPWATCH (START / PAUSE / RESUME / RESET / LAP)
    // =========================================================
    const stopwatchDisplay = document.getElementById("stopwatchDisplay");
    const swStartPauseBtn = document.getElementById("swStartPauseBtn");
    const swLapBtn = document.getElementById("swLapBtn");
    const swResetBtn = document.getElementById("swResetBtn");
    const lapsWrapper = document.getElementById("lapsWrapper");
    const lapsList = document.getElementById("lapsList");

    let swRunning = false;
    let swElapsedMs = 0;
    let swLastTick = 0;
    let swInterval = null;
    let laps = [];
    let lastLapTotalMs = 0;

    function formatStopwatch(ms) {
        const totalCentis = Math.floor(ms / 10);
        const centis = totalCentis % 100;
        const totalSecs = Math.floor(totalCentis / 100);
        const secs = totalSecs % 60;
        const mins = Math.floor(totalSecs / 60) % 60;
        const hrs = Math.floor(totalSecs / 3600);
        return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}<span class="ms-part">.${pad2(centis)}</span>`;
    }

    function formatStopwatchPlain(ms) {
        const totalCentis = Math.floor(ms / 10);
        const centis = totalCentis % 100;
        const totalSecs = Math.floor(totalCentis / 100);
        const secs = totalSecs % 60;
        const mins = Math.floor(totalSecs / 60) % 60;
        const hrs = Math.floor(totalSecs / 3600);
        return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}.${pad2(centis)}`;
    }

    function renderStopwatch() {
        stopwatchDisplay.innerHTML = formatStopwatch(swElapsedMs);
        swStartPauseBtn.innerHTML = swRunning
            ? '<i class="fa-solid fa-pause"></i> <span>Pauza</span>'
            : (swElapsedMs > 0
                ? '<i class="fa-solid fa-play"></i> <span>Davom ettirish</span>'
                : '<i class="fa-solid fa-play"></i> <span>Boshlash</span>');
        swLapBtn.disabled = !swRunning && swElapsedMs === 0;
    }

    function renderLaps() {
        if (laps.length === 0) {
            lapsWrapper.style.display = "none";
            lapsList.innerHTML = "";
            return;
        }
        lapsWrapper.style.display = "block";
        lapsList.innerHTML = laps
            .slice()
            .reverse()
            .map(item => `
                <li class="lap-row">
                    <span>Lap #${item.num}</span>
                    <span>+${formatStopwatchPlain(item.diffMs)}</span>
                    <span>${formatStopwatchPlain(item.totalMs)}</span>
                </li>
            `)
            .join("");
    }

    swStartPauseBtn.addEventListener("click", () => {
        if (!swRunning) {
            swRunning = true;
            swLastTick = performance.now();
            swInterval = setInterval(() => {
                const nowPerf = performance.now();
                swElapsedMs += nowPerf - swLastTick;
                swLastTick = nowPerf;
                stopwatchDisplay.innerHTML = formatStopwatch(swElapsedMs);
            }, 25);
        } else {
            swRunning = false;
            clearInterval(swInterval);
        }
        renderStopwatch();
    });

    swLapBtn.addEventListener("click", () => {
        if (!swRunning && swElapsedMs === 0) return;
        const diffMs = swElapsedMs - lastLapTotalMs;
        lastLapTotalMs = swElapsedMs;
        laps.push({
            num: laps.length + 1,
            diffMs,
            totalMs: swElapsedMs
        });
        renderLaps();
    });

    swResetBtn.addEventListener("click", () => {
        swRunning = false;
        clearInterval(swInterval);
        swElapsedMs = 0;
        lastLapTotalMs = 0;
        laps = [];
        renderStopwatch();
        renderLaps();
    });

    renderStopwatch();

    // =========================================================
    // TIMER (HOURS / MINUTES / SECONDS + SOUND ON FINISH)
    // =========================================================
    const timerHoursInput = document.getElementById("timerHours");
    const timerMinutesInput = document.getElementById("timerMinutes");
    const timerSecondsInput = document.getElementById("timerSeconds");
    const timerDisplay = document.getElementById("timerDisplay");
    const timerProgressBar = document.getElementById("timerProgressBar");
    const timerStartPauseBtn = document.getElementById("timerStartPauseBtn");
    const timerResetBtn = document.getElementById("timerResetBtn");

    let timerRunning = false;
    let timerTotalSeconds = 300;
    let timerRemainingSeconds = 300;
    let timerInterval = null;

    function readTimerInputsToSeconds() {
        const h = Math.max(0, Math.min(99, parseInt(timerHoursInput.value, 10) || 0));
        const m = Math.max(0, Math.min(59, parseInt(timerMinutesInput.value, 10) || 0));
        const s = Math.max(0, Math.min(59, parseInt(timerSecondsInput.value, 10) || 0));
        return h * 3600 + m * 60 + s;
    }

    function formatHMS(sec) {
        const safe = Math.max(0, Math.floor(sec));
        const hrs = Math.floor(safe / 3600);
        const mins = Math.floor((safe % 3600) / 60);
        const secs = safe % 60;
        return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
    }

    function renderTimer() {
        timerDisplay.textContent = formatHMS(timerRemainingSeconds);
        const pct = timerTotalSeconds > 0
            ? Math.max(0, Math.min(100, (timerRemainingSeconds / timerTotalSeconds) * 100))
            : 0;
        timerProgressBar.style.width = `${pct}%`;

        timerStartPauseBtn.innerHTML = timerRunning
            ? '<i class="fa-solid fa-pause"></i> <span>Pauza</span>'
            : '<i class="fa-solid fa-play"></i> <span>Boshlash</span>';
    }

    [timerHoursInput, timerMinutesInput, timerSecondsInput].forEach(inp => {
        inp.addEventListener("change", () => {
            if (timerRunning) return;
            const secs = readTimerInputsToSeconds();
            timerTotalSeconds = secs;
            timerRemainingSeconds = secs;
            renderTimer();
        });
    });

    timerStartPauseBtn.addEventListener("click", () => {
        if (!timerRunning) {
            if (timerRemainingSeconds <= 0) {
                const secs = readTimerInputsToSeconds();
                if (secs <= 0) return;
                timerTotalSeconds = secs;
                timerRemainingSeconds = secs;
            }
            if (timerTotalSeconds === 0) {
                timerTotalSeconds = timerRemainingSeconds;
            }
            timerRunning = true;
            renderTimer();

            timerInterval = setInterval(() => {
                timerRemainingSeconds -= 1;
                if (timerRemainingSeconds <= 0) {
                    timerRemainingSeconds = 0;
                    clearInterval(timerInterval);
                    timerRunning = false;
                    renderTimer();
                    triggerAlarmModal("Taymer yakunlandi!", "Belgilangan vaqt tugadi.");
                } else {
                    renderTimer();
                }
            }, 1000);
        } else {
            timerRunning = false;
            clearInterval(timerInterval);
            renderTimer();
        }
    });

    timerResetBtn.addEventListener("click", () => {
        timerRunning = false;
        clearInterval(timerInterval);
        const secs = readTimerInputsToSeconds();
        timerTotalSeconds = secs;
        timerRemainingSeconds = secs;
        renderTimer();
    });

    renderTimer();

    // =========================================================
    // ALARM SYSTEM (MULTIPLE ALARMS, TOGGLE, DELETE, SOUND)
    // =========================================================
    const alarmForm = document.getElementById("alarmForm");
    const alarmTimeInput = document.getElementById("alarmTimeInput");
    const alarmLabelInput = document.getElementById("alarmLabelInput");
    const alarmList = document.getElementById("alarmList");

    function renderAlarms() {
        if (!state.alarms.length) {
            alarmList.innerHTML = `<p class="alarm-empty">Hozircha budilniklar qo‘shilmagan.</p>`;
            return;
        }

        alarmList.innerHTML = state.alarms
            .map(alarm => `
                <div class="alarm-item ${alarm.enabled ? "active-alarm" : ""}">
                    <div>
                        <div class="alarm-time-text">${alarm.time}</div>
                        <div class="alarm-label-text">${escapeHtml(alarm.label || "Budilnik")}</div>
                    </div>
                    <div class="alarm-right">
                        <label class="switch" title="Yoqish / O‘chirish">
                            <input type="checkbox" class="alarm-toggle" data-id="${alarm.id}" ${alarm.enabled ? "checked" : ""} />
                            <span class="slider"></span>
                        </label>
                        <button type="button" class="delete-btn" data-id="${alarm.id}" title="O‘chirish" aria-label="Delete alarm">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            `)
            .join("");

        document.querySelectorAll(".alarm-toggle").forEach(chk => {
            chk.addEventListener("change", () => {
                const target = state.alarms.find(a => a.id === chk.dataset.id);
                if (target) {
                    target.enabled = chk.checked;
                    target.lastTriggeredDate = "";
                    saveState();
                    renderAlarms();
                }
            });
        });

        document.querySelectorAll(".delete-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                state.alarms = state.alarms.filter(a => a.id !== btn.dataset.id);
                saveState();
                renderAlarms();
            });
        });
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    alarmForm.addEventListener("submit", e => {
        e.preventDefault();
        const timeVal = alarmTimeInput.value;
        if (!timeVal) return;

        const newAlarm = {
            id: `alarm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            time: timeVal,
            label: alarmLabelInput.value.trim(),
            enabled: true,
            lastTriggeredDate: ""
        };

        state.alarms.push(newAlarm);
        saveState();
        renderAlarms();
        alarmLabelInput.value = "";
    });

    renderAlarms();
    applyAllSettings();
});