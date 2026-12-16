# User guide

The generator is a single page: choose a type, fill in the fields, and the QR code updates as you type. Download a PNG or SVG, copy the image, or print it. Everything happens in your browser — nothing is uploaded, and the app keeps working offline once it has loaded.

Your selected type, field entries, and output options are remembered on this device so you can pick up where you left off. The WiFi password is the one exception: it is never saved.

## QR types

### Link
Encodes a website address. If you leave out the scheme, `https://` is added automatically. Scanners open the page in a browser.

The address is encoded exactly as you type it — scheme and host casing are preserved. That is deliberate: QR codes pack uppercase-only text more compactly (alphanumeric mode) than mixed-case text (byte mode), so an all-caps URL like `HTTP://CAOR.CA/HOME` produces a smaller code than its lowercase equivalent. URL schemes and hosts are case-insensitive, so the link works either way.

### Text
Encodes any text verbatim, including line breaks. Longer text produces a denser (harder to scan) code, so keep it short.

### Email
Produces a `mailto:` code. The scanner opens the visitor's mail app with the address, subject, and message pre-filled. Nothing is sent automatically. Only an address, only a subject, or any combination works.

### Phone
Produces a `tel:` code; scanning offers to dial the number. Formatting characters you type (spaces, dashes, parentheses) are stripped, and a leading `+` is preserved.

### SMS
Produces an `SMSTO:` code that opens the visitor's messaging app with the number — and, if you provide one, a pre-filled message the visitor reviews before sending.

### WiFi
Encodes network credentials so phones can join without typing the password.

- **Security:** choose *WPA/WPA2* for virtually all modern networks, *WEP* only for legacy gear, or *Open network* when there is no password.
- **Hidden network:** tick this if the SSID is not broadcast.
- Special characters in the name or password are encoded automatically; type them exactly as configured on the router.

### Location
Encodes a `geo:` URI with latitude and longitude. Scanners open a maps application. The optional place name is shown by some map apps. Coordinates use decimal degrees (e.g. `43.6426`, `-79.3871`).

### Contact
Builds a vCard 3.0 with first/last name, organization, job title, mobile phone, email, website, address, and notes. Only the fields you fill in are included. Scanners offer to save the contact. At least a first or last name is required.

### Event
Builds a calendar event (vCalendar). Give it a title and date; add a start time for a timed event or leave times blank for an all-day event. Location and description are optional.

Times are *floating*: the event is created at that wall-clock time in the scanner's own timezone, which is what you want for local showings and open houses.

## Output options

- **Error correction** — how much of the code can be damaged or obscured and still scan. *Medium* (~15%) is the right default. Choose *Quartile* or *High* when the code will be printed small, placed on a textured surface, or partially covered by branding. *Low* allows the densest code but tolerates almost no damage.
- **PNG download size** — the pixel size of PNG downloads (SVG is resolution-independent). The image is rendered at the next larger whole-pixel scale so modules stay crisp.

## Exporting

- **Download PNG** — raster image at the chosen size; best for documents and slides.
- **Download SVG** — vector image; best for print and scaling to any size.
- **Copy image** — puts the PNG on your clipboard for pasting into chats and docs (where the browser allows it).
- **Print** — prints just the QR code, centered.

The **Encoded payload** disclosure shows the exact string encoded in the code — useful for debugging scanners or reusing the payload elsewhere. The caption under the code reports the QR version, module count, and encoding mode: numeric and alphanumeric modes pack characters more densely than byte mode, which is why two URLs of similar length can produce different-sized codes.

## Troubleshooting

- **"This content is too big for one QR code"** — the payload exceeds QR capacity (about 2,900 characters at the lowest error correction). Shorten the text or raise the error-correction trade-off by using a shorter payload.
- **A field is flagged in red** — the message under the field says what to fix; the code appears once everything is valid.
- **The code scans to the wrong result** — open *Encoded payload* and check the string; most surprises come from a missing `https://`, a typo'd SSID, or a colon in a WiFi password that was typed differently on the router.
- **Nothing updates after a deploy** — hard-refresh once; the service worker replaces itself automatically on the next visit.