# pdfExtract

Upload a PDF, preview its pages, and select and reorder the pages you want to keep. Then generate and download a new PDF with those pages.

## Live demo

The hosted link will be added after deployment.

<!-- [Open pdfExtract](https://your-app-url) -->

## Run locally

### Prerequisites

- Node.js 24 and pnpm 10
- A running MongoDB instance or a MongoDB Atlas connection string
- A Google OAuth client of type **Web application**

### 1. Install dependencies

Run this command from the repository root.

```sh
pnpm install
```

### 2. Configure the environment

Copy the example files from the repository root.

**PowerShell**

```powershell
Copy-Item client/.env.example client/.env
Copy-Item server/.env.example server/.env
```

**Bash**

```sh
cp client/.env.example client/.env
cp server/.env.example server/.env
```

Set `MONGODB_URI` in both files to the same MongoDB database. The examples use `mongodb://127.0.0.1:27017/pdfextract`.

Add `http://localhost:3000/api/auth/callback/google` to the authorized redirect URIs for your Google OAuth client. Set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` in `client/.env` to the client ID and secret. If the OAuth app is in testing mode, add the Google account you plan to sign in with as a test user.

Run the following command and paste its output into `AUTH_SECRET` in `client/.env`.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

The example files already set `NEXT_PUBLIC_API_URL` to `http://localhost:3001` and `CORS_ORIGIN` to `http://localhost:3000`.

### 3. Start the app

Start the frontend and API together from the repository root.

```sh
pnpm dev:all
```

Open [http://localhost:3000](http://localhost:3000) and sign in with Google. Upload a PDF from the dashboard, select and drag pages into order, then click **Generate PDF** and **Download PDF**.

The API runs on port `3001`. To check that it is running, open [http://localhost:3001/health](http://localhost:3001/health).

## Screenshots

Screenshots will be added after deployment.

### Landing page

<!-- ![Landing page with Google sign-in](docs/screenshots/landing-page.png) -->

### Upload dashboard

<!-- ![Dashboard with the PDF upload area](docs/screenshots/upload-dashboard.png) -->

### Editor with selected pages

<!-- ![PDF editor showing page thumbnails and reordered selections](docs/screenshots/editor.png) -->

### PDF ready to download

<!-- ![Generated PDF ready to download](docs/screenshots/download-ready.png) -->
