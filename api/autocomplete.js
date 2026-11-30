// Serverless function (Vercel): GET /api/autocomplete?text=...
// Returns location suggestions from Geoapify. The API key stays on the server.

const MAX_TEXT_LENGTH = 100

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEOAPIFY_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'Search is not configured on the server.' })
  }

  const text = String(req.query.text ?? '').trim()
  if (text.length < 2 || text.length > MAX_TEXT_LENGTH) {
    return res.status(200).json({ suggestions: [] })
  }

  try {
    const url = new URL('https://api.geoapify.com/v1/geocode/autocomplete')
    url.searchParams.set('text', text)
    url.searchParams.set('limit', '5')
    url.searchParams.set('apiKey', apiKey)

    const upstream = await fetch(url)
    if (!upstream.ok) throw new Error(`Autocomplete failed (${upstream.status})`)

    const data = await upstream.json()
    const suggestions = (data.features ?? [])
      .map((f) => f.properties?.formatted)
      .filter(Boolean)

    return res.status(200).json({ suggestions: [...new Set(suggestions)] })
  } catch {
    return res.status(200).json({ suggestions: [] })
  }
}
