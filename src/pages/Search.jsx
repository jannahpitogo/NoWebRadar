import { useState } from 'react'
import Attribution from '../components/Attribution.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import '../styles/Search.css'

export default function Search() {
  const [location, setLocation] = useState('')
  const [noWebsiteOnly, setNoWebsiteOnly] = useState(false)
  const [results, setResults] = useState([])
  const [isPartial, setIsPartial] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useScrollReveal([results, error, isLoading, hasSearched])

  const handleSearch = async (e) => {
    e.preventDefault()
    setHasSearched(true)
    setIsLoading(true)
    setError('')
    setIsPartial(false)

    const params = new URLSearchParams({
      location: location.trim(),
      noWebsiteOnly: String(noWebsiteOnly),
    })

    try {
      const res = await fetch(`/api/search?${params}`)
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(data.error || 'Search failed. Please try again.')
      }
      // Guard against a 200 that isn't our API's JSON (e.g. the dev server returning source code).
      if (!Array.isArray(data.results)) {
        throw new Error('Search is unavailable right now. Please try again.')
      }

      setResults(data.results)
      setIsPartial(data.partial === true)
    } catch (err) {
      setResults([])
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="search-page">
      <section className="search-section" data-reveal>
        <h1>Find Local Businesses</h1>

        <form onSubmit={handleSearch} className="search-form">
          <div className="form-group">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              type="text"
              placeholder="Enter city, neighborhood, or area"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
          </div>

          <div className="form-group checkbox-group">
            <input
              id="noWebsite"
              type="checkbox"
              checked={noWebsiteOnly}
              onChange={(e) => setNoWebsiteOnly(e.target.checked)}
            />
            <label htmlFor="noWebsite">No website only</label>
          </div>

          <button type="submit" className="search-button" disabled={isLoading}>
            {isLoading ? 'Searching…' : 'Search'}
          </button>
        </form>
      </section>

      {hasSearched && (
        <section className="results-section" aria-live="polite" data-reveal>
          {isLoading && (
            <div className="no-results">
              <p>Looking up businesses…</p>
            </div>
          )}

          {!isLoading && error && (
            <div className="no-results">
              <p>{error}</p>
            </div>
          )}

          {!isLoading && !error && results.length > 0 && (
            <div className="results-container">
              <h2>Results ({results.length})</h2>
              {isPartial && (
                <p className="partial-note">
                  Some categories could not be loaded, so this list may be incomplete. Try again in a moment.
                </p>
              )}
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Category</th>
                    <th>Address</th>
                    <th>Website</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((business) => (
                    <tr key={business.id}>
                      <td>
                        {business.name}
                        {business.phone && <div className="sub-text">{business.phone}</div>}
                      </td>
                      <td>{business.category || '—'}</td>
                      <td className="address">{business.address || '—'}</td>
                      <td className={`website ${business.hasWebsite ? 'has-website' : 'no-website'}`}>
                        {business.hasWebsite ? 'Yes' : 'No'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && !error && results.length === 0 && (
            <div className="no-results">
              <p>No results found. Try a different location.</p>
            </div>
          )}
        </section>
      )}

      {!hasSearched && (
        <section className="demo-info">
          <p>Enter a location to find nearby businesses without a website.</p>
        </section>
      )}

      <Attribution />
    </div>
  )
}
