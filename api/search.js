// Serverless function (Vercel): GET /api/search?location=...&noWebsiteOnly=true
// Geocodes the location with Geoapify, then returns nearby places across all supported categories.
// The API key stays on the server (GEOAPIFY_API_KEY), never in the browser.

// Label shown in results -> Geoapify category code.
// Codes are checked against Geoapify's Places OpenAPI spec.
const CATEGORY_MAP = {
  Restaurants: 'catering.restaurant',
  Salons: 'service.beauty.hairdresser',
  Dentists: 'healthcare.dentist',
  Gyms: 'sport.fitness.fitness_centre',
  Cafes: 'catering.cafe',
  Bakeries: 'commercial.food_and_drink.bakery',
  'Pet Stores': 'commercial.pet',
  Florists: 'commercial.florist',
}

const SEARCH_RADIUS_METERS = 5000
const MAX_LOCATION_LENGTH = 100
// One request per category, so busy categories (e.g. restaurants) can't crowd out the others.
const RESULT_LIMIT_PER_CATEGORY = 50

async function geocode(text, apiKey) {
  const url = new URL('https://api.geoapify.com/v1/geocode/search')
  url.searchParams.set('text', text)
  url.searchParams.set('limit', '1')
  url.searchParams.set('apiKey', apiKey)

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`)

  const data = await res.json()
  const coords = data.features?.[0]?.geometry?.coordinates // [lon, lat]
  if (!coords) return null
  return { lon: coords[0], lat: coords[1] }
}

async function searchCategory({ lon, lat, code, apiKey }) {
  const url = new URL('https://api.geoapify.com/v2/places')
  url.searchParams.set('categories', code)
  url.searchParams.set('filter', `circle:${lon},${lat},${SEARCH_RADIUS_METERS}`)
  url.searchParams.set('bias', `proximity:${lon},${lat}`)
  url.searchParams.set('limit', String(RESULT_LIMIT_PER_CATEGORY))
  url.searchParams.set('apiKey', apiKey)

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Places lookup failed (${res.status})`)

  const data = await res.json()
  return data.features ?? []
}

// Runs one lookup per category in parallel and merges the results, dropping duplicates.
// A failed category (e.g. a rate-limit error) does not fail the whole search: the other
// categories are still returned and `partial` is set. If every category fails, it throws.
async function searchPlaces({ lon, lat, apiKey }) {
  const settled = await Promise.allSettled(
    Object.values(CATEGORY_MAP).map((code) => searchCategory({ lon, lat, code, apiKey })),
  )

  const succeeded = settled.filter((r) => r.status === 'fulfilled')
  if (succeeded.length === 0) {
    throw settled[0].reason
  }
  const partial = succeeded.length < settled.length

  const seen = new Set()
  const features = []
  for (const feature of succeeded.flatMap((r) => r.value)) {
    const key = feature.properties?.place_id ?? feature.id
    if (key && seen.has(key)) continue
    if (key) seen.add(key)
    features.push(feature)
  }
  return { features, partial }
}

// Returns the label for the first supported category the place has.
function getCategoryLabel(placeCategories = []) {
  for (const [label, code] of Object.entries(CATEGORY_MAP)) {
    if (placeCategories.includes(code)) return label
  }
  return ''
}

// OpenStreetMap data stores the website under a few different keys, depending on the editor.
function getWebsite(props) {
  return props.website || props.contact?.website || props.datasource?.raw?.website || ''
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEOAPIFY_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'Search is not configured on the server.' })
  }

  const location = String(req.query.location ?? '').trim()
  const noWebsiteOnly = req.query.noWebsiteOnly === 'true'

  if (!location) {
    return res.status(400).json({ error: 'Enter a location.' })
  }
  if (location.length > MAX_LOCATION_LENGTH) {
    return res.status(400).json({ error: `Location must be ${MAX_LOCATION_LENGTH} characters or fewer.` })
  }

  try {
    const point = await geocode(location, apiKey)
    if (!point) {
      return res.status(404).json({ error: `Could not find "${location}". Try a different location.` })
    }

    const { features, partial } = await searchPlaces({ ...point, apiKey })

    let results = features
      .map((f, index) => {
        const props = f.properties ?? {}
        const website = getWebsite(props)
        return {
          id: props.place_id ?? `${index}`,
          name: props.name ?? '',
          category: getCategoryLabel(props.categories),
          address: props.formatted ?? '',
          phone: props.contact?.phone ?? '',
          website,
          hasWebsite: Boolean(website),
        }
      })
      .filter((place) => place.name)

    if (noWebsiteOnly) {
      results = results.filter((place) => !place.hasWebsite)
    }

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate')
    // Don't let a partial (degraded) response sit in the CDN cache for an hour.
    if (partial) res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json({ results, partial })
  } catch (err) {
    console.error(err)
    return res.status(502).json({ error: 'Search is unavailable right now. Please try again.' })
  }
}
