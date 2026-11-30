# NoWebRadar

NoWebRadar helps web designers find local businesses that have no website. It is a React single-page app for searching by location, then showing nearby businesses in several categories and whether each one has a website, so a designer can spot potential clients quickly.

> **Status:** early MVP. Search uses live data from the [Geoapify](https://www.geoapify.com/) Places API through a serverless function. Ratings are not shown, because Geoapify's data (OpenStreetMap) does not include them.

## Features

- **Home page** with a hero, a three-step "How it works" section, a benefits section, and a call to action.
- **Search page** with a location field, a "no website only" filter, and a results table showing each business's category, address, and website status.
- **Light and dark themes** switched from the navigation bar. The choice is saved in the browser.
- **Responsive layout** for phones, tablets, and desktops.
- **Client-side routing** between `/` and `/search` with React Router.

## Tech stack

| Area | Tools |
| --- | --- |
| UI | React 19 (`react`, `react-dom`) |
| Routing | React Router 7 (`react-router-dom`) |
| Build and dev server | Vite 8 with `@vitejs/plugin-react` |
| Linting | Oxlint (`oxlint`) with React rules |
| Typography | DM Sans, loaded from Google Fonts |
| Styling | Plain CSS with custom properties (no CSS framework) |

## Getting started

Requirements: a current Node.js LTS release and npm.

```bash
# Install dependencies
npm install

# Start the dev server with hot reload (default: http://localhost:5173)
npm run dev

# Lint the source
npm run lint

# Create a production build in dist/
npm run build

# Serve the production build locally
npm run preview
```

## Project structure

```
nowebradar/
├── index.html              # HTML shell; loads the DM Sans font and mounts #root
├── vite.config.js          # Vite config (React plugin only)
├── vercel.json             # Rewrites page routes to index.html (leaves /api alone)
├── api/
│   └── search.js           # Serverless function: Geoapify geocoding and places lookup
├── .oxlintrc.json          # Lint rules
├── package.json
├── public/
│   ├── favicon.svg         # Browser tab icon
│   └── icons.svg           # SVG sprite
└── src/
    ├── main.jsx            # Entry point: imports global CSS and renders <App /> in StrictMode
    ├── App.jsx             # Router setup, theme state, and the shared Nav
    ├── App.css             # Navigation, theme switch, and responsive nav styles
    ├── index.css           # Design tokens (light and dark colors), base body styles
    ├── components/
    │   ├── nav.jsx         # Top navigation: logo, "How it works" link, theme switch
    │   ├── Attribution.jsx # OpenStreetMap / Geoapify credit shown on Home and Search
    │   ├── Logo.jsx        # Inline SVG logo (radar sweep with a "no website" slash)
    │   └── ThemeSwitch.jsx # Accessible on/off switch for dark mode
    ├── pages/
    │   ├── Home.jsx        # Landing page (route /)
    │   └── Search.jsx      # Search form and results table (route /search)
    ├── styles/
    │   ├── Home.css        # Landing page styles and breakpoints
    │   └── Search.css      # Search page styles and breakpoints
    └── assets/             # Template images (hero.png, react.svg, vite.svg); not all are used
```

## How the app works

### Entry and routing

`src/main.jsx` loads `index.css` and `App.css`, then renders `<App />` into `#root`. `App.jsx` wraps the app in a `BrowserRouter`:

| Path | Component | Purpose |
| --- | --- | --- |
| `/` | `Home` | Landing page |
| `/search` | `Search` | Search and results |

The `Nav` component is rendered above the routes, so it appears on every page.

### Theme

- `App.jsx` holds the theme state (`'light'` or `'dark'`). The default is light.
- On load, the saved value is read from `localStorage` under the key `nowebradar-theme`. If storage is blocked or the value is invalid, the app uses light.
- Each change sets `document.documentElement.dataset.theme` and saves the value. Storage errors are caught, so the theme still applies for the current visit.
- `src/index.css` defines colors as custom properties on `:root` (light) and `:root[data-theme="dark"]` (dark). Components use these variables, so changing a color means editing one place.

### Navigation

- `nav.jsx` shows the logo with a link home, a "How it works" button that smooth-scrolls to `#how-it-works` on the Home page, and the `ThemeSwitch`.
- `ThemeSwitch.jsx` is a `<button role="switch">` with `aria-checked`. "On" means dark mode.

### Search page

- The form has two inputs: `location` (text) and `noWebsiteOnly` (checkbox). They are controlled React state.
- Submitting the form runs `handleSearch`. It filters the sample data and shows the results table, or a "No results" message when nothing matches.
- Before the first search, a note says that sample data is shown.

## Current limitations

- **Website status is a lead, not a fact.** A business is marked "No" when OpenStreetMap has no website tag for it, which can mean the business has none or that nobody added it.
- **No ratings.** Geoapify does not provide review data.
- **Results are capped at 50 per category** (about 400 at most) within a 5 km radius of the location.
- **Categories are mapped by hand.** Restaurants, salons, dentists, gyms, cafes, bakeries, pet stores, and florists are searched. Plumbers are not included because Geoapify has no plumber category. See `CATEGORY_MAP` in `api/search.js`.
- **No backend storage.** Nothing is saved between visits except the theme choice.
- **Template leftovers.** The `src/assets/` images and the `public/icons.svg` sprite are not used by the app.

## Running with live search

The search needs a Geoapify API key, which stays on the server.

Create a file named `.env` in the project root (it is git-ignored, so never commit your key):

```
GEOAPIFY_API_KEY=your_key_here
```

Then run:

```bash
npx vercel dev   # runs the app and /api/search locally
```

`npm run dev` serves only the front end, so `/api/search` will not respond there.

## Roadmap

- Add sorting, pagination, and export of results.
- Store saved searches and leads.

## Design notes

- **Colors:** teal-green accent (`#1F8F6A` in light mode, `#6BCDAA` in dark mode) on a soft blue-gray background.
- **Font:** DM Sans, weights 400 to 700, loaded with `display=swap`.
- **Breakpoints:** navigation shrinks below 600px. Home and Search step down section padding and headings at 768px and 480px. On Search, the form stacks on narrow screens and the results table scrolls sideways.

## Contributing

1. Create a branch from `main`.
2. Run `npm run lint` and `npm run build` before opening a pull request.
3. Describe user-visible changes in the pull request, including any responsive or dark-mode effects.

## License

No license has been set for this project yet. All rights are reserved by the author until one is added.
