# Melaka Family Holiday — Google Sheets + Cloudflare Pages

## 1. Create the editable sheet
1. In Google Drive choose New > File upload and upload `melaka-itinerary-template.xlsx`.
2. Open it in Google Sheets, then File > Save as Google Sheets (if prompted).
3. Keep the first row unchanged. Edit/add/delete rows; each row is an activity. Use dates as `2026-12-14`, etc. and times like `8:30 am`.
4. Set Share > General access > Anyone with the link > Viewer. **Only you should have Editor permission.** Do not put private information in the sheet. This read-only public sharing is necessary for the simple no-login connection.
5. Copy the spreadsheet ID from the URL: `/spreadsheets/d/SPREADSHEET_ID/edit`.
6. Find the tab's numeric `gid` from the URL (e.g. `gid=0`).

## 2. Deploy to Cloudflare Pages
IMPORTANT: Cloudflare Pages Functions are NOT deployed by dashboard Direct Upload. Deploy this folder via Wrangler CLI or a Git-connected Pages project. (A static-only ZIP upload would display the saved fallback itinerary, but NOT live Sheet updates.)

Recommended: Git-connected Pages project. Upload the project files to a GitHub repository and connect it under Cloudflare Workers & Pages > Create > Pages > Connect to Git. Set build command blank, build output directory `.` and root directory to the repository root. Ensure `functions/api/itinerary.js` is in the repo. On Pages > Settings > Variables and Secrets set:
  GOOGLE_SHEET_ID = your spreadsheet ID
  GOOGLE_SHEET_GID = numeric gid
Redeploy after setting variables. Check `https://YOUR_SITE.pages.dev/api/itinerary` returns JSON rows.

Alternative Wrangler CLI (requires Node.js): `npx wrangler pages deploy . --project-name melaka-family-holiday` from this folder. Create the Pages project first, configure variables, then redeploy. Never upload the XLSX/CSV templates or this README as public assets if they contain personal data; the build package provided here excludes them.

## 3. How edits work
Edit the sheet. On next website refresh, the browser loads the latest sheet rows via the Cloudflare Function (up to about one minute cache). The site sorts times chronologically and links addresses to Google Maps. If Sheets is unavailable, the built-in saved itinerary remains visible. A status line tells travellers which version they are seeing.

## Security and limitations
The sheet is readable by anyone with its link and the public website exposes the itinerary; use only non-sensitive travel information. The API is read-only. HTTPS is provided by Cloudflare Pages. No dashboard or passwords are deployed. Never put credentials into the sheet or frontend. Google Sheets may change its CSV export behavior; test after deployment.

## Columns
`date`, `time`, `title`, `subtitle`, `address`, `reference_url`, `opening_hours`, `backup`, `backup_url`, `notes`.
For `backup`, you can enter a restaurant or a semicolon-separated set of options. `backup_url` is one HTTPS URL. The page automatically converts the address to a Google Maps search link.
