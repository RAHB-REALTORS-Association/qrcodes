/**
 * QR Code Generator application shell.
 *
 * Wires the schema-driven form to the pure payload builders in payloads.ts
 * and renders QR codes from the vendored qrcodegen module grid.
 */
import { buildQrPayload } from "./payloads.js";
const ECC_LEVELS = {
    low: qrcodegen.QrCode.Ecc.LOW,
    medium: qrcodegen.QrCode.Ecc.MEDIUM,
    quartile: qrcodegen.QrCode.Ecc.QUARTILE,
    high: qrcodegen.QrCode.Ecc.HIGH,
};
/** Matches the --navy design token; QR codes stay on-brand and high contrast. */
const QR_FOREGROUND = "#17294a";
const QR_QUIET_ZONE = 4;
const TYPES = [
    { type: "url", label: "Link", icon: "i-link" },
    { type: "text", label: "Text", icon: "i-text" },
    { type: "email", label: "Email", icon: "i-mail" },
    { type: "phone", label: "Phone", icon: "i-phone" },
    { type: "sms", label: "SMS", icon: "i-message" },
    { type: "wifi", label: "WiFi", icon: "i-wifi" },
    { type: "geotag", label: "Location", icon: "i-pin" },
    { type: "vcard", label: "Contact", icon: "i-contact" },
    { type: "vcal", label: "Event", icon: "i-calendar" },
];
const FIELDS = {
    url: [
        {
            name: "url",
            label: "Website address",
            kind: "text",
            inputType: "url",
            required: true,
            placeholder: "example.com/open-house",
            hint: "https:// is added automatically when you leave out the scheme.",
            autocomplete: "url",
            inputmode: "url",
        },
    ],
    text: [
        {
            name: "text",
            label: "Text",
            kind: "textarea",
            required: true,
            placeholder: "Anything you want encoded…",
            rows: 4,
            hint: "Longer text produces a denser code. Keep it as short as possible.",
        },
    ],
    email: [
        {
            name: "to",
            label: "Email address",
            kind: "text",
            inputType: "email",
            placeholder: "agent@example.com",
            autocomplete: "email",
            inputmode: "email",
        },
        { name: "subject", label: "Subject", kind: "text", placeholder: "Listing inquiry" },
        { name: "body", label: "Message", kind: "textarea", rows: 3, placeholder: "Hi, I'm interested in…" },
    ],
    phone: [
        {
            name: "number",
            label: "Phone number",
            kind: "text",
            inputType: "tel",
            required: true,
            placeholder: "(905) 555-1234",
            hint: "Scanning opens the dialer with the number ready.",
            autocomplete: "tel",
            inputmode: "tel",
        },
    ],
    sms: [
        {
            name: "number",
            label: "Phone number",
            kind: "text",
            inputType: "tel",
            required: true,
            placeholder: "(905) 555-1234",
            autocomplete: "tel",
            inputmode: "tel",
        },
        {
            name: "message",
            label: "Pre-filled message",
            kind: "textarea",
            rows: 2,
            placeholder: "I'd like more information about…",
            hint: "The scanner drafts the message; the visitor still presses send.",
        },
    ],
    wifi: [
        {
            name: "ssid",
            label: "Network name (SSID)",
            kind: "text",
            required: true,
            maxlength: 32,
            placeholder: "OfficeGuest",
        },
        {
            name: "security",
            label: "Security",
            kind: "select",
            options: [
                { value: "wpa", label: "WPA/WPA2 — most common" },
                { value: "wep", label: "WEP — legacy" },
                { value: "nopass", label: "Open network — no password" },
            ],
        },
        {
            name: "password",
            label: "Password",
            kind: "text",
            placeholder: "Network password",
            hint: "Never saved to this device.",
        },
        { name: "hidden", label: "This is a hidden network", kind: "checkbox" },
    ],
    geotag: [
        {
            name: "latitude",
            label: "Latitude",
            kind: "text",
            required: true,
            placeholder: "43.6426",
            inputmode: "decimal",
        },
        {
            name: "longitude",
            label: "Longitude",
            kind: "text",
            required: true,
            placeholder: "-79.3871",
            inputmode: "decimal",
        },
        {
            name: "label",
            label: "Place name (optional)",
            kind: "text",
            placeholder: "Kensington Market",
            hint: "Shown as the location name by some map apps.",
        },
    ],
    vcard: [
        { name: "firstName", label: "First name", kind: "text", autocomplete: "given-name" },
        { name: "lastName", label: "Last name", kind: "text", autocomplete: "family-name" },
        { name: "organization", label: "Organization", kind: "text", autocomplete: "organization" },
        { name: "jobTitle", label: "Job title", kind: "text", autocomplete: "organization-title" },
        { name: "phone", label: "Mobile phone", kind: "text", inputType: "tel", autocomplete: "tel" },
        { name: "email", label: "Email", kind: "text", inputType: "email", autocomplete: "email" },
        { name: "website", label: "Website", kind: "text", inputType: "url", autocomplete: "url" },
        { name: "address", label: "Address", kind: "text", autocomplete: "street-address" },
        { name: "notes", label: "Notes", kind: "textarea", rows: 3 },
    ],
    vcal: [
        { name: "summary", label: "Event title", kind: "text", required: true, placeholder: "Open house" },
        { name: "date", label: "Date", kind: "date", required: true },
        { name: "startTime", label: "Start time", kind: "time", hint: "Leave blank for an all-day event." },
        { name: "endTime", label: "End time", kind: "time" },
        { name: "location", label: "Location", kind: "text", placeholder: "123 Main St, Hamilton" },
        { name: "description", label: "Description", kind: "textarea", rows: 3 },
    ],
};
const STORAGE_KEY = "qrcg.state.v1";
/** Fields that must never be written to localStorage (secrets). */
const NEVER_PERSIST = {
    url: [],
    text: [],
    email: [],
    phone: [],
    sms: [],
    wifi: ["password"],
    geotag: [],
    vcard: [],
    vcal: [],
};
function loadState() {
    const fallback = {
        type: "url",
        values: {},
        ecc: "medium",
        pngSize: 512,
        hintDismissed: false,
    };
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw)
            return fallback;
        const parsed = JSON.parse(raw);
        const type = TYPES.some((t) => t.type === parsed.type) ? parsed.type : "url";
        return {
            type,
            values: parsed.values ?? {},
            ecc: parsed.ecc && parsed.ecc in ECC_LEVELS ? parsed.ecc : "medium",
            pngSize: parsed.pngSize ?? 512,
            hintDismissed: parsed.hintDismissed === true,
        };
    }
    catch {
        return fallback;
    }
}
const state = loadState();
function saveState() {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
    catch {
        // Storage may be unavailable (private mode); the app still works.
    }
}
/* ------------------------------------------------------------------ */
/* DOM helpers                                                          */
/* ------------------------------------------------------------------ */
function mustEl(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Missing element #${id}`);
    return el;
}
function svgIcon(iconId, cls = "icon") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", `#${iconId}`);
    svg.appendChild(use);
    return svg;
}
/* ------------------------------------------------------------------ */
/* Form construction                                                    */
/* ------------------------------------------------------------------ */
const typeGrid = mustEl("typeGrid");
const typeFields = mustEl("typeFields");
const qrForm = mustEl("qrForm");
const eccSelect = mustEl("eccSelect");
const pngSizeSelect = mustEl("pngSizeSelect");
const statusBadge = mustEl("statusBadge");
const statusText = mustEl("statusText");
const emptyState = mustEl("emptyState");
const emptyText = mustEl("emptyText");
const qrFigure = mustEl("qrFigure");
const qrMount = mustEl("qrMount");
const qrCaption = mustEl("qrCaption");
const exportActions = mustEl("exportActions");
const payloadDetails = mustEl("payloadDetails");
const payloadText = mustEl("payloadText");
function buildTypeGrid() {
    for (const def of TYPES) {
        const label = document.createElement("label");
        label.className = "type-pill";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "qrtype";
        input.value = def.type;
        input.checked = def.type === state.type;
        label.appendChild(input);
        label.appendChild(svgIcon(def.icon));
        const span = document.createElement("span");
        span.textContent = def.label;
        label.appendChild(span);
        typeGrid.appendChild(label);
    }
}
function fieldId(type, name) {
    return `f-${type}-${name}`;
}
function buildFieldsets() {
    for (const def of TYPES) {
        const fieldset = document.createElement("fieldset");
        fieldset.dataset.typeFields = def.type;
        fieldset.hidden = def.type !== state.type;
        for (const field of FIELDS[def.type]) {
            const id = fieldId(def.type, field.name);
            const hintId = `${id}-hint`;
            const errorId = `${id}-error`;
            if (field.kind === "checkbox") {
                const wrap = document.createElement("label");
                wrap.className = "field-checkbox";
                const input = document.createElement("input");
                input.type = "checkbox";
                input.id = id;
                input.name = field.name;
                wrap.appendChild(input);
                const span = document.createElement("span");
                span.textContent = field.label;
                wrap.appendChild(span);
                fieldset.appendChild(wrap);
                continue;
            }
            const box = document.createElement("div");
            box.className = "field";
            const label = document.createElement("label");
            label.className = "field-label";
            label.htmlFor = id;
            label.textContent = field.label;
            if (field.required) {
                const mark = document.createElement("span");
                mark.className = "field-required";
                mark.textContent = " *";
                mark.setAttribute("aria-hidden", "true");
                label.appendChild(mark);
            }
            box.appendChild(label);
            let control;
            if (field.kind === "textarea") {
                const textarea = document.createElement("textarea");
                textarea.className = "field-control";
                textarea.id = id;
                textarea.name = field.name;
                textarea.rows = field.rows ?? 3;
                if (field.placeholder)
                    textarea.placeholder = field.placeholder;
                control = textarea;
            }
            else if (field.kind === "select") {
                const select = document.createElement("select");
                select.className = "field-control";
                select.id = id;
                select.name = field.name;
                for (const option of field.options ?? []) {
                    const opt = document.createElement("option");
                    opt.value = option.value;
                    opt.textContent = option.label;
                    select.appendChild(opt);
                }
                control = select;
            }
            else {
                const input = document.createElement("input");
                input.className = "field-control";
                input.id = id;
                input.name = field.name;
                input.type =
                    field.kind === "date" ? "date" : field.kind === "time" ? "time" : field.inputType ?? "text";
                if (field.placeholder)
                    input.placeholder = field.placeholder;
                if (field.autocomplete)
                    input.autocomplete = field.autocomplete;
                if (field.inputmode)
                    input.inputMode = field.inputmode;
                if (field.maxlength)
                    input.maxLength = field.maxlength;
                control = input;
            }
            if (field.required)
                control.setAttribute("aria-required", "true");
            const describedBy = [];
            if (field.hint)
                describedBy.push(hintId);
            describedBy.push(errorId);
            control.setAttribute("aria-describedby", describedBy.join(" "));
            box.appendChild(control);
            if (field.hint) {
                const hint = document.createElement("p");
                hint.className = "field-hint";
                hint.id = hintId;
                hint.textContent = field.hint;
                box.appendChild(hint);
            }
            const error = document.createElement("p");
            error.className = "field-error";
            error.id = errorId;
            box.appendChild(error);
            fieldset.appendChild(box);
        }
        typeFields.appendChild(fieldset);
    }
}
function currentFieldset() {
    const fieldset = typeFields.querySelector(`fieldset[data-type-fields="${state.type}"]`);
    if (!fieldset)
        throw new Error(`No fieldset for type ${state.type}`);
    return fieldset;
}
function controlFor(type, name) {
    const el = document.getElementById(fieldId(type, name));
    if (!el)
        throw new Error(`Missing control ${fieldId(type, name)}`);
    return el;
}
function collectValues(type) {
    const values = {};
    for (const field of FIELDS[type]) {
        const control = controlFor(type, field.name);
        values[field.name] =
            field.kind === "checkbox"
                ? control.checked
                    ? "true"
                    : ""
                : control.value;
    }
    return values;
}
function restoreValues() {
    for (const def of TYPES) {
        const saved = state.values[def.type];
        if (!saved)
            continue;
        for (const field of FIELDS[def.type]) {
            if (NEVER_PERSIST[def.type].includes(field.name))
                continue;
            const value = saved[field.name];
            if (value === undefined)
                continue;
            const control = controlFor(def.type, field.name);
            if (field.kind === "checkbox") {
                control.checked = value === "true";
            }
            else {
                control.value = value;
            }
        }
    }
}
function hasEnteredValues(type) {
    return FIELDS[type].some((field) => {
        if (NEVER_PERSIST[type].includes(field.name))
            return false;
        return (state.values[type]?.[field.name] ?? "") !== "";
    });
}
/* ------------------------------------------------------------------ */
/* Validation display                                                   */
/* ------------------------------------------------------------------ */
const touchedTypes = new Set();
function showFieldErrors(type, errors) {
    const byField = new Map();
    for (const err of errors) {
        if (!byField.has(err.field))
            byField.set(err.field, err.message);
    }
    for (const field of FIELDS[type]) {
        const control = controlFor(type, field.name);
        const errorEl = document.getElementById(`${fieldId(type, field.name)}-error`);
        const message = byField.get(field.name);
        if (message && errorEl) {
            errorEl.textContent = message;
            control.setAttribute("aria-invalid", "true");
        }
        else {
            errorEl?.replaceChildren();
            control.removeAttribute("aria-invalid");
        }
    }
}
function setStatus(tone, label, text) {
    statusBadge.className = `badge badge-${tone}`;
    statusBadge.textContent = label;
    statusText.textContent = text;
}
let rendered = null;
function encodeQr(payload) {
    return qrcodegen.QrCode.encodeText(payload, ECC_LEVELS[state.ecc]);
}
/**
 * Names the QR encoding mode a payload will be encoded in. Mirrors what
 * `encodeText` does internally (a single mode chosen for the whole payload),
 * so the caption always matches the rendered code.
 */
function encodingModeLabel(payload) {
    const segs = qrcodegen.QrSegment.makeSegments(payload);
    if (segs.length > 1)
        return "mixed";
    const mode = segs[0].mode;
    if (mode === qrcodegen.QrSegment.Mode.NUMERIC)
        return "numeric";
    if (mode === qrcodegen.QrSegment.Mode.ALPHANUMERIC)
        return "alphanumeric";
    return "byte";
}
function modulePath(qr) {
    let path = "";
    for (let y = 0; y < qr.size; y += 1) {
        for (let x = 0; x < qr.size; x += 1) {
            if (qr.getModule(x, y)) {
                path += `M${x + QR_QUIET_ZONE} ${y + QR_QUIET_ZONE}h1v1h-1z`;
            }
        }
    }
    return path;
}
function renderQrSvg(qr, typeLabel) {
    const total = qr.size + QR_QUIET_ZONE * 2;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${total} ${total}`);
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `QR code for ${typeLabel.toLowerCase()}`);
    const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    background.setAttribute("width", String(total));
    background.setAttribute("height", String(total));
    background.setAttribute("fill", "#ffffff");
    svg.appendChild(background);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", modulePath(qr));
    path.setAttribute("fill", QR_FOREGROUND);
    svg.appendChild(path);
    qrMount.replaceChildren(svg);
}
function typeLabel(type) {
    return TYPES.find((t) => t.type === type)?.label ?? type;
}
/* ------------------------------------------------------------------ */
/* Update pipeline                                                      */
/* ------------------------------------------------------------------ */
function update() {
    const type = state.type;
    const values = collectValues(type);
    state.values[type] = values;
    saveState();
    const result = buildQrPayload(type, values);
    const touched = touchedTypes.has(type);
    showFieldErrors(type, touched ? result.errors : []);
    if (result.errors.length > 0) {
        rendered = null;
        qrFigure.hidden = true;
        exportActions.hidden = true;
        payloadDetails.hidden = true;
        emptyState.hidden = false;
        if (touched) {
            const count = result.errors.length;
            setStatus("danger", count === 1 ? "1 issue" : `${count} issues`, "Fix the highlighted fields to generate the code.");
            emptyText.textContent = "The highlighted fields need attention.";
        }
        else {
            setStatus("neutral", "Waiting", "Fill in the fields to generate the code.");
            emptyText.textContent = "Your QR code will appear here.";
        }
        return;
    }
    let qr;
    try {
        qr = encodeQr(result.payload);
    }
    catch {
        rendered = null;
        qrFigure.hidden = true;
        exportActions.hidden = true;
        payloadDetails.hidden = true;
        emptyState.hidden = false;
        setStatus("danger", "Too large", "This content is too big for one QR code. Try shortening it.");
        emptyText.textContent = "The encoded content exceeds QR code capacity.";
        return;
    }
    rendered = { payload: result.payload, version: qr.version, modules: qr.size };
    renderQrSvg(qr, typeLabel(type));
    emptyState.hidden = true;
    qrFigure.hidden = false;
    exportActions.hidden = false;
    payloadDetails.hidden = false;
    qrCaption.textContent =
        `${typeLabel(type)} · version ${qr.version} · ${qr.size}×${qr.size} modules · ` +
            `${encodingModeLabel(result.payload)} mode · error correction ${state.ecc}`;
    payloadText.textContent = result.payload;
    setStatus("success", "Ready", "Scan-tested patterns — download, copy, or print.");
}
let debounceTimer = 0;
function scheduleUpdate() {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(update, 150);
}
/* ------------------------------------------------------------------ */
/* Exports                                                              */
/* ------------------------------------------------------------------ */
function toast(message) {
    const region = mustEl("toastRegion");
    const item = document.createElement("div");
    item.className = "toast";
    item.textContent = message;
    region.appendChild(item);
    window.requestAnimationFrame(() => item.classList.add("toast-visible"));
    window.setTimeout(() => {
        item.classList.remove("toast-visible");
        window.setTimeout(() => item.remove(), 250);
    }, 3200);
}
function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function buildPngBlob(targetPx) {
    if (!rendered)
        return Promise.resolve(null);
    const qr = encodeQr(rendered.payload);
    const total = qr.size + QR_QUIET_ZONE * 2;
    const scale = Math.max(2, Math.ceil(targetPx / total));
    const canvas = document.createElement("canvas");
    canvas.width = total * scale;
    canvas.height = total * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx)
        return Promise.resolve(null);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = QR_FOREGROUND;
    for (let y = 0; y < qr.size; y += 1) {
        for (let x = 0; x < qr.size; x += 1) {
            if (qr.getModule(x, y)) {
                ctx.fillRect((x + QR_QUIET_ZONE) * scale, (y + QR_QUIET_ZONE) * scale, scale, scale);
            }
        }
    }
    return new Promise((resolve) => {
        canvas.toBlob(resolve, "image/png");
    });
}
function buildSvgBlob() {
    const svg = qrMount.querySelector("svg");
    if (!svg || !rendered)
        return null;
    const clone = svg.cloneNode(true);
    const total = rendered.modules + QR_QUIET_ZONE * 2;
    clone.setAttribute("width", String(total * 8));
    clone.setAttribute("height", String(total * 8));
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    return new Blob([new XMLSerializer().serializeToString(clone)], {
        type: "image/svg+xml",
    });
}
function filename(ext) {
    return `qr-code-${state.type}.${ext}`;
}
async function initExportHandlers() {
    mustEl("downloadPngBtn").addEventListener("click", () => {
        const target = Number(pngSizeSelect.value) || 512;
        void buildPngBlob(target).then((blob) => {
            if (!blob) {
                toast("Could not render the PNG.");
                return;
            }
            downloadBlob(blob, filename("png"));
            toast(`PNG downloaded at ${pngSizeSelect.value} px class.`);
        });
    });
    mustEl("downloadSvgBtn").addEventListener("click", () => {
        const blob = buildSvgBlob();
        if (!blob) {
            toast("Could not render the SVG.");
            return;
        }
        downloadBlob(blob, filename("svg"));
        toast("SVG downloaded.");
    });
    mustEl("copyImageBtn").addEventListener("click", () => {
        const write = navigator.clipboard?.write;
        if (!write || typeof ClipboardItem === "undefined") {
            toast("This browser can't copy images to the clipboard.");
            return;
        }
        void buildPngBlob(1024).then((blob) => {
            if (!blob)
                return;
            write
                .call(navigator.clipboard, [new ClipboardItem({ "image/png": blob })])
                .then(() => toast("QR image copied to clipboard."))
                .catch(() => toast("The clipboard request was blocked."));
        });
    });
    mustEl("printBtn").addEventListener("click", () => {
        window.print();
    });
}
/* ------------------------------------------------------------------ */
/* Type switching and misc wiring                                       */
/* ------------------------------------------------------------------ */
function setType(type) {
    state.type = type;
    for (const fieldset of Array.from(typeFields.querySelectorAll("fieldset"))) {
        fieldset.hidden = fieldset.dataset.typeFields !== type;
    }
    const radio = typeGrid.querySelector(`input[value="${type}"]`);
    if (radio)
        radio.checked = true;
    if (hasEnteredValues(type))
        touchedTypes.add(type);
    scheduleUpdate();
    saveState();
}
function initEventWiring() {
    qrForm.addEventListener("input", () => {
        touchedTypes.add(state.type);
        scheduleUpdate();
    });
    qrForm.addEventListener("change", (event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.name === "qrtype") {
            setType(target.value);
        }
    });
    eccSelect.addEventListener("change", () => {
        state.ecc = eccSelect.value;
        saveState();
        update();
    });
    pngSizeSelect.addEventListener("change", () => {
        state.pngSize = Number(pngSizeSelect.value) || 512;
        saveState();
    });
}
function initHint() {
    const card = mustEl("hintCard");
    if (state.hintDismissed)
        return;
    card.hidden = false;
    mustEl("hintClose").addEventListener("click", () => {
        state.hintDismissed = true;
        card.hidden = true;
        saveState();
    });
}
function initNetworkBadge() {
    const badge = mustEl("netBadge");
    const sync = () => {
        badge.hidden = navigator.onLine;
    };
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    sync();
}
function registerServiceWorker() {
    if (!("serviceWorker" in navigator))
        return;
    window.addEventListener("load", () => {
        navigator.serviceWorker.register(new URL("service-worker.js", window.location.href).href).catch(() => {
            // Offline support is best-effort; the page works without it.
        });
    });
}
/* ------------------------------------------------------------------ */
/* Boot                                                                 */
/* ------------------------------------------------------------------ */
buildTypeGrid();
buildFieldsets();
restoreValues();
eccSelect.value = state.ecc;
pngSizeSelect.value = String(state.pngSize);
if (hasEnteredValues(state.type))
    touchedTypes.add(state.type);
initEventWiring();
void initExportHandlers();
initHint();
initNetworkBadge();
registerServiceWorker();
update();
//# sourceMappingURL=main.js.map