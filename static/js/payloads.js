/**
 * Pure QR payload builders and validation.
 *
 * This module has no DOM or vendor dependencies so it can be exercised
 * directly by `node --test` (via native TypeScript type stripping).
 *
 * Encoding notes (fixes over the previous jquery.qrcode implementation):
 * - WiFi, vCard, and vCal values are escaped per their respective specs.
 * - vCard and vCal use RFC-compliant CRLF line endings.
 * - vCard omits empty optional fields instead of emitting blank properties.
 * - vCal emits a stable UID, a UTC DTSTAMP, and floating (device-local)
 *   DTSTART times rather than an incorrect "Z"-suffixed local time.
 * - mailto:, tel:, and SMSTO: payloads are percent-encoded/normalized.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function str(values, name) {
    return (values[name] ?? "").trim();
}
function ok(payload) {
    return { payload, errors: [] };
}
function error(field, message) {
    return { payload: "", errors: [{ field, message }] };
}
function fail(errors) {
    return { payload: "", errors };
}
/**
 * Escapes a value for WiFi QR payloads. Characters \ ; , : " are
 * backslash-escaped per the commonly implemented Wi-Fi Alliance quick-connect
 * convention.
 */
export function escapeWifiValue(value) {
    return value.replace(/([\\;,:"])/g, "\\$1");
}
/** Escapes text for vCard (RFC 6350) and iCalendar (RFC 5545) values. */
function escapeStructuredText(value) {
    return value
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r\n|\r|\n/g, "\\n");
}
/**
 * Normalizes a user-entered URL to an absolute http(s) URL, or null.
 *
 * The URL is returned as typed (only `https://` is prepended when no scheme
 * is given) instead of via `URL.href`, because the WHATWG parser lowercases
 * scheme and host — and a single lowercase character pushes the whole payload
 * from the compact alphanumeric QR encoding mode into byte mode, producing a
 * larger code. Scheme and host are case-insensitive per RFC 3986, so the
 * preserved spelling still resolves to the same site.
 */
function normalizeHttpUrl(raw) {
    let candidate = raw;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
        candidate = `https://${candidate}`;
    }
    try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
            return null;
        return candidate;
    }
    catch {
        return null;
    }
}
/** Strips formatting from a phone number, keeping a leading "+". */
function normalizePhone(raw) {
    const hasPlus = raw.startsWith("+");
    const digits = raw.replace(/\D/g, "");
    if (digits.length < 3 || digits.length > 20)
        return null;
    return (hasPlus ? "+" : "") + digits;
}
function buildUrl(values) {
    const raw = str(values, "url");
    if (!raw)
        return error("url", "Enter a website address.");
    const normalized = normalizeHttpUrl(raw);
    if (normalized === null) {
        return error("url", "Enter a valid http:// or https:// address.");
    }
    return ok(normalized);
}
function buildText(values) {
    const raw = values.text ?? "";
    if (raw.trim() === "")
        return error("text", "Enter the text to encode.");
    // Preserve the text exactly as entered (internal/edge spacing can matter).
    return ok(raw);
}
function buildEmail(values) {
    const to = str(values, "to");
    const subject = str(values, "subject");
    const body = str(values, "body");
    if (!to && !subject && !body) {
        return error("to", "Enter an email address, subject, or message.");
    }
    if (to && !EMAIL_RE.test(to)) {
        return error("to", "Enter a valid email address.");
    }
    let payload = `mailto:${to}`;
    const params = [];
    if (subject)
        params.push(`subject=${encodeURIComponent(subject)}`);
    if (body)
        params.push(`body=${encodeURIComponent(body)}`);
    if (params.length > 0)
        payload += `?${params.join("&")}`;
    return ok(payload);
}
function buildPhone(values) {
    const raw = str(values, "number");
    if (!raw)
        return error("number", "Enter a phone number.");
    const normalized = normalizePhone(raw);
    if (normalized === null) {
        return error("number", "Enter a valid phone number (3–20 digits).");
    }
    return ok(`tel:${normalized}`);
}
function buildSms(values) {
    const raw = str(values, "number");
    if (!raw)
        return error("number", "Enter a phone number.");
    const normalized = normalizePhone(raw);
    if (normalized === null) {
        return error("number", "Enter a valid phone number (3–20 digits).");
    }
    const message = (values.message ?? "").trim();
    // SMSTO:<number>:<message> is the most widely supported convention.
    // Colons inside the message are safe: scanners split on the first two.
    if (!message)
        return ok(`SMSTO:${normalized}`);
    return ok(`SMSTO:${normalized}:${message}`);
}
function buildWifi(values) {
    const ssid = str(values, "ssid");
    const security = str(values, "security") || "wpa";
    // WiFi passwords may legitimately contain leading/trailing spaces.
    const password = values.password ?? "";
    const hidden = values.hidden === "true";
    const errors = [];
    if (!ssid) {
        errors.push({ field: "ssid", message: "Enter the network name (SSID)." });
    }
    else if (ssid.length > 32) {
        errors.push({ field: "ssid", message: "SSID cannot exceed 32 characters." });
    }
    if (security !== "nopass" && password === "") {
        errors.push({
            field: "password",
            message: "Enter the network password, or choose an open network.",
        });
    }
    if (errors.length > 0)
        return fail(errors);
    const type = security === "wep" ? "WEP" : security === "nopass" ? "nopass" : "WPA";
    let payload = `WIFI:T:${type};S:${escapeWifiValue(ssid)}`;
    if (security !== "nopass")
        payload += `;P:${escapeWifiValue(password)}`;
    if (hidden)
        payload += ";H:true";
    payload += ";";
    return ok(payload);
}
function buildGeotag(values) {
    const latRaw = str(values, "latitude");
    const lngRaw = str(values, "longitude");
    const label = str(values, "label");
    const errors = [];
    let lat = NaN;
    let lng = NaN;
    if (!latRaw) {
        errors.push({ field: "latitude", message: "Enter a latitude." });
    }
    else {
        lat = Number(latRaw);
        if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
            errors.push({ field: "latitude", message: "Latitude must be between -90 and 90." });
        }
    }
    if (!lngRaw) {
        errors.push({ field: "longitude", message: "Enter a longitude." });
    }
    else {
        lng = Number(lngRaw);
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
            errors.push({ field: "longitude", message: "Longitude must be between -180 and 180." });
        }
    }
    if (errors.length > 0)
        return fail(errors);
    const round = (n) => Number(n.toFixed(6));
    const coords = `${round(lat)},${round(lng)}`;
    if (label)
        return ok(`geo:${coords}?q=${coords}(${encodeURIComponent(label)})`);
    return ok(`geo:${coords}`);
}
function buildVCard(values) {
    const first = str(values, "firstName");
    const last = str(values, "lastName");
    if (!first && !last) {
        return error("firstName", "Enter at least a first or last name.");
    }
    const errors = [];
    const email = str(values, "email");
    if (email && !EMAIL_RE.test(email)) {
        errors.push({ field: "email", message: "Enter a valid email address." });
    }
    const website = str(values, "website");
    let websiteHref = null;
    if (website) {
        websiteHref = normalizeHttpUrl(website);
        if (websiteHref === null) {
            errors.push({ field: "website", message: "Enter a valid http:// or https:// address." });
        }
    }
    if (errors.length > 0)
        return fail(errors);
    const esc = escapeStructuredText;
    const lines = ["BEGIN:VCARD", "VERSION:3.0"];
    lines.push(`N:${esc(last)};${esc(first)};;;`);
    const displayName = [first, last].filter((part) => part !== "").join(" ");
    lines.push(`FN:${esc(displayName)}`);
    const org = str(values, "organization");
    if (org)
        lines.push(`ORG:${esc(org)}`);
    const jobTitle = str(values, "jobTitle");
    if (jobTitle)
        lines.push(`TITLE:${esc(jobTitle)}`);
    const phone = str(values, "phone");
    if (phone)
        lines.push(`TEL;TYPE=CELL:${esc(phone)}`);
    if (email)
        lines.push(`EMAIL;TYPE=INTERNET:${esc(email)}`);
    if (websiteHref !== null)
        lines.push(`URL:${websiteHref}`);
    const address = str(values, "address");
    if (address)
        lines.push(`ADR;TYPE=WORK:;;${esc(address)};;;;`);
    const notes = str(values, "notes");
    if (notes)
        lines.push(`NOTE:${esc(notes)}`);
    lines.push("END:VCARD");
    return ok(lines.join("\r\n"));
}
function randomUid() {
    const domain = "@qrcodes.oncornerstone.app";
    const cryptoObj = globalThis.crypto;
    if (cryptoObj !== undefined && typeof cryptoObj.randomUUID === "function") {
        return `${cryptoObj.randomUUID()}${domain}`;
    }
    const fallback = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    return `${fallback}${domain}`;
}
function formatUtcStamp(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return (`${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
        `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`);
}
/** Strict YYYY-MM-DD check that rejects calendar-invalid dates like 2026-02-30. */
function isValidIsoDate(date) {
    if (!DATE_RE.test(date))
        return false;
    const parts = date.split("-").map(Number);
    const year = parts[0] ?? 0;
    const month = parts[1] ?? 0;
    const day = parts[2] ?? 0;
    const dt = new Date(Date.UTC(year, month - 1, day));
    return (dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day);
}
function buildVCal(values, options) {
    const title = str(values, "summary");
    const date = str(values, "date");
    const start = str(values, "startTime");
    const end = str(values, "endTime");
    const errors = [];
    if (!title)
        errors.push({ field: "summary", message: "Enter an event title." });
    if (!date) {
        errors.push({ field: "date", message: "Enter an event date." });
    }
    else if (!isValidIsoDate(date)) {
        errors.push({ field: "date", message: "Enter a valid date (YYYY-MM-DD)." });
    }
    if (start && !TIME_RE.test(start)) {
        errors.push({ field: "startTime", message: "Enter a valid start time (HH:MM)." });
    }
    if (end && !TIME_RE.test(end)) {
        errors.push({ field: "endTime", message: "Enter a valid end time (HH:MM)." });
    }
    if (start && end && start && end && end <= start) {
        errors.push({ field: "endTime", message: "End time must be after the start time." });
    }
    if (errors.length > 0)
        return fail(errors);
    const day = date.replace(/-/g, "");
    const uid = options.uid ?? randomUid();
    const stamp = formatUtcStamp(options.now ?? new Date());
    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//RAHB//QR Code Generator//EN",
        "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${stamp}`,
    ];
    if (start) {
        // Floating time: the scanner creates the event in the device's local zone.
        lines.push(`DTSTART:${day}T${start.replace(":", "")}00`);
        if (end)
            lines.push(`DTEND:${day}T${end.replace(":", "")}00`);
    }
    else {
        lines.push(`DTSTART;VALUE=DATE:${day}`);
    }
    const esc = escapeStructuredText;
    lines.push(`SUMMARY:${esc(title)}`);
    const location = str(values, "location");
    if (location)
        lines.push(`LOCATION:${esc(location)}`);
    const description = str(values, "description");
    if (description)
        lines.push(`DESCRIPTION:${esc(description)}`);
    lines.push("END:VEVENT", "END:VCALENDAR");
    return ok(lines.join("\r\n"));
}
/**
 * Builds the encoded payload for a QR type, reporting per-field errors when
 * the inputs are incomplete or invalid. On error the payload is empty.
 */
export function buildQrPayload(type, values, options = {}) {
    switch (type) {
        case "url":
            return buildUrl(values);
        case "text":
            return buildText(values);
        case "email":
            return buildEmail(values);
        case "phone":
            return buildPhone(values);
        case "sms":
            return buildSms(values);
        case "wifi":
            return buildWifi(values);
        case "geotag":
            return buildGeotag(values);
        case "vcard":
            return buildVCard(values);
        case "vcal":
            return buildVCal(values, options);
    }
}
//# sourceMappingURL=payloads.js.map