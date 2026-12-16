import { test } from "node:test";
import assert from "node:assert/strict";

import { buildQrPayload, escapeWifiValue } from "../src/payloads.ts";

test("url: bare domain normalizes to https", () => {
	const result = buildQrPayload("url", { url: "example.com/listings" });
	assert.deepEqual(result.errors, []);
	assert.equal(result.payload, "https://example.com/listings");
});

test("url: explicit scheme is preserved as typed", () => {
	const result = buildQrPayload("url", { url: "http://example.com" });
	assert.equal(result.payload, "http://example.com");
});

test("url: typed casing is preserved for compact alphanumeric encoding", () => {
	const caps = buildQrPayload("url", { url: "HTTP://CAOR.CA/HOME" });
	assert.deepEqual(caps.errors, []);
	assert.equal(caps.payload, "HTTP://CAOR.CA/HOME");
	const mixed = buildQrPayload("url", { url: "Http://Caor.Ca/Home" });
	assert.equal(mixed.payload, "Http://Caor.Ca/Home");
	const bare = buildQrPayload("url", { url: "CAOR.CA/HOME" });
	assert.equal(bare.payload, "https://CAOR.CA/HOME");
});

test("url: valid non-http URLs are rejected", () => {
	const bad = buildQrPayload("url", { url: "javascript:alert(1)" });
	assert.equal(bad.payload, "");
	assert.equal(bad.errors[0]?.field, "url");
});

test("url: empty and invalid inputs are rejected", () => {
	assert.equal(buildQrPayload("url", { url: "" }).errors[0]?.field, "url");
	const bad = buildQrPayload("url", { url: "ftp://example.com" });
	assert.equal(bad.payload, "");
	assert.equal(bad.errors[0]?.field, "url");
});

test("text: passes through exactly, rejects blank", () => {
	const result = buildQrPayload("text", { text: "  Hello, world!  " });
	assert.equal(result.payload, "  Hello, world!  ");
	assert.deepEqual(result.errors, []);
	assert.equal(buildQrPayload("text", { text: "   " }).errors[0]?.field, "text");
});

test("email: percent-encodes subject and body", () => {
	const result = buildQrPayload("email", {
		to: "agent@example.com",
		subject: "Listing tour — 123 Main St & Pine",
		body: "Hi! Are you available Saturday?",
	});
	assert.deepEqual(result.errors, []);
	assert.equal(
		result.payload,
		"mailto:agent@example.com" +
			"?subject=" + encodeURIComponent("Listing tour — 123 Main St & Pine") +
			"&body=" + encodeURIComponent("Hi! Are you available Saturday?"),
	);
});

test("email: subject-only is allowed, bad address is rejected", () => {
	const subjectOnly = buildQrPayload("email", { subject: "Open house" });
	assert.equal(subjectOnly.payload, "mailto:?subject=Open%20house");
	assert.equal(buildQrPayload("email", { to: "not-an-email" }).errors[0]?.field, "to");
	assert.equal(buildQrPayload("email", {}).errors[0]?.field, "to");
});

test("phone: normalizes formatting and keeps leading plus", () => {
	assert.equal(buildQrPayload("phone", { number: "(905) 555-1234" }).payload, "tel:9055551234");
	assert.equal(buildQrPayload("phone", { number: "+1 905.555.1234" }).payload, "tel:+19055551234");
	assert.equal(buildQrPayload("phone", { number: "12" }).errors[0]?.field, "number");
});

test("sms: SMSTO format, message optional, colons safe in message", () => {
	assert.equal(
		buildQrPayload("sms", { number: "9055551234", message: "" }).payload,
		"SMSTO:9055551234",
	);
	assert.equal(
		buildQrPayload("sms", { number: "9055551234", message: "TOUR: 123 Main" }).payload,
		"SMSTO:9055551234:TOUR: 123 Main",
	);
	assert.equal(buildQrPayload("sms", { number: "" }).errors[0]?.field, "number");
});

test("wifi: escapes reserved characters in SSID and password", () => {
	assert.equal(escapeWifiValue('a\\b;c,d:e"f'), "a\\\\b\\;c\\,d\\:e\\\"f");
	const result = buildQrPayload("wifi", {
		ssid: "My:Network",
		security: "wpa",
		password: "p;ass,word",
	});
	assert.equal(result.payload, "WIFI:T:WPA;S:My\\:Network;P:p\\;ass\\,word;");
});

test("wifi: open network omits password, hidden flag, password required for secured", () => {
	const open = buildQrPayload("wifi", { ssid: "Cafe Guest", security: "nopass" });
	assert.equal(open.payload, "WIFI:T:nopass;S:Cafe Guest;");
	const hidden = buildQrPayload("wifi", {
		ssid: "Hidden",
		security: "wep",
		password: "key",
		hidden: "true",
	});
	assert.equal(hidden.payload, "WIFI:T:WEP;S:Hidden;P:key;H:true;");
	const missing = buildQrPayload("wifi", { ssid: "Home", security: "wpa" });
	assert.equal(missing.errors.some((e) => e.field === "password"), true);
	const long = buildQrPayload("wifi", { ssid: "x".repeat(33), security: "nopass" });
	assert.equal(long.errors.some((e) => e.field === "ssid"), true);
});

test("wifi: password spaces are preserved", () => {
	const result = buildQrPayload("wifi", { ssid: "Home", security: "wpa", password: " lead trail " });
	assert.equal(result.payload, "WIFI:T:WPA;S:Home;P: lead trail ;");
});

test("geotag: builds geo URI, encodes label, validates ranges", () => {
	const plain = buildQrPayload("geotag", { latitude: "43.6532", longitude: "-79.3832" });
	assert.equal(plain.payload, "geo:43.6532,-79.3832");
	const labeled = buildQrPayload("geotag", {
		latitude: "43.6532",
		longitude: "-79.3832",
		label: "CN Tower, Toronto",
	});
	assert.equal(labeled.payload, "geo:43.6532,-79.3832?q=43.6532,-79.3832(CN%20Tower%2C%20Toronto)");
	assert.equal(
		buildQrPayload("geotag", { latitude: "91", longitude: "0" }).errors[0]?.field,
		"latitude",
	);
	assert.equal(
		buildQrPayload("geotag", { latitude: "0", longitude: "abc" }).errors[0]?.field,
		"longitude",
	);
	assert.equal(buildQrPayload("geotag", {}).errors.length, 2);
});

test("vcard: CRLF line endings, omits empty fields, escapes specials", () => {
	const result = buildQrPayload("vcard", {
		firstName: "Ada",
		lastName: "L, O'@Brien;Jr",
		organization: "RAHB Realty",
		phone: "+1 905 555 1234",
		email: "ada@example.com",
	});
	assert.deepEqual(result.errors, []);
	const lines = result.payload.split("\r\n");
	assert.equal(lines[0], "BEGIN:VCARD");
	assert.equal(lines[1], "VERSION:3.0");
	assert.equal(lines[2], "N:L\\, O'@Brien\\;Jr;Ada;;;");
	assert.equal(lines[3], "FN:Ada L\\, O'@Brien\\;Jr");
	assert.equal(lines[4], "ORG:RAHB Realty");
	assert.equal(lines[5], "TEL;TYPE=CELL:+1 905 555 1234");
	assert.equal(lines[6], "EMAIL;TYPE=INTERNET:ada@example.com");
	assert.equal(lines[lines.length - 1], "END:VCARD");
	// No blank optional properties were emitted.
	assert.equal(result.payload.includes("TITLE:"), false);
	assert.equal(result.payload.includes("URL:"), false);
	assert.equal(result.payload.includes("NOTE:"), false);
});

test("vcard: requires a name, escapes newlines in notes", () => {
	assert.equal(buildQrPayload("vcard", {}).errors[0]?.field, "firstName");
	const result = buildQrPayload("vcard", { lastName: "Smith", notes: "Line one\nLine two" });
	assert.equal(result.payload.includes("NOTE:Line one\\nLine two"), true);
});

test("vcal: all-day event uses VALUE=DATE with valid UID and DTSTAMP", () => {
	const result = buildQrPayload(
		"vcal",
		{ summary: "Open House, 123 Main", date: "2026-12-20" },
		{ uid: "test-uid@example", now: new Date(Date.UTC(2026, 11, 15, 12, 34, 56)) },
	);
	assert.deepEqual(result.errors, []);
	const lines = result.payload.split("\r\n");
	assert.equal(lines[0], "BEGIN:VCALENDAR");
	assert.equal(lines[1], "VERSION:2.0");
	assert.ok(lines.includes("UID:test-uid@example"));
	assert.ok(lines.includes("DTSTAMP:20261215T123456Z"));
	assert.ok(lines.includes("DTSTART;VALUE=DATE:20261220"));
	assert.ok(lines.includes("SUMMARY:Open House\\, 123 Main"));
	assert.equal(lines[lines.length - 1], "END:VCALENDAR");
	assert.equal(lines[lines.length - 2], "END:VEVENT");
});

test("vcal: timed event emits floating DTSTART/DTEND without Z", () => {
	const result = buildQrPayload("vcal", {
		summary: "Listing showing",
		date: "2026-12-20",
		startTime: "14:30",
		endTime: "15:30",
		location: "123 Main St",
	});
	const lines = result.payload.split("\r\n");
	assert.ok(lines.includes("DTSTART:20261220T143000"));
	assert.ok(lines.includes("DTEND:20261220T153000"));
	assert.ok(lines.includes("LOCATION:123 Main St"));
});

test("vcal: generates a UID when none is supplied", () => {
	const result = buildQrPayload("vcal", { summary: "Event", date: "2026-01-01" });
	const uidLine = result.payload.split("\r\n").find((line) => line.startsWith("UID:"));
	assert.match(uidLine ?? "", /^UID:.+@qrcodes\.oncornerstone\.app$/);
});

test("vcal: validates required fields, date format, and time order", () => {
	assert.equal(buildQrPayload("vcal", {}).errors.length, 2);
	assert.equal(
		buildQrPayload("vcal", { summary: "X", date: "2026-02-30" }).errors[0]?.field,
		"date",
	);
	const badOrder = buildQrPayload("vcal", {
		summary: "X",
		date: "2026-01-01",
		startTime: "15:00",
		endTime: "09:00",
	});
	assert.equal(badOrder.errors[0]?.field, "endTime");
	assert.equal(
		buildQrPayload("vcal", { summary: "X", date: "2026-01-01", startTime: "25:00" }).errors[0]
			?.field,
		"startTime",
	);
});