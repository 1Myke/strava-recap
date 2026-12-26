# Strava Recap Maker

A polished, client-side-only recap maker for your Strava activity export. Import `activities.csv` or open Demo Mode; parsing, stats, and image export all run locally in your browser. No Strava API credentials, OAuth, backend, or database are used.

## Run locally

```bash
npm install
npm run dev
```

## Export your activities

In Strava, open **Settings → My Account → Download or Delete Your Account → Request Your Archive**. When the archive is ready, download and unzip it, then choose the `activities.csv` file in Strava Recap Maker. The uploader also accepts drag and drop. CSV columns are mapped from common Strava headings such as Activity Date, Activity Name, Activity Type, Distance, Moving Time, and Elevation Gain.

## Deploy to GitHub Pages

1. Push this project to a GitHub repository.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
3. This repository includes a GitHub Actions workflow that builds the Vite app and publishes `dist/` on pushes to `main`.
4. The Vite configuration uses `base: './'`, so the app loads from a repository subpath.

No Strava Authorization Callback Domain needs to be configured: this app has no OAuth or API connection.

## Privacy

Activity CSV files are parsed in memory in the current browser tab. They are not uploaded or saved. The recap image is generated locally when you click **Download recap image**. Refreshing or closing the page clears imported data.
