import { useEffect, useRef, useState } from 'react'
import Attribution from '../components/Attribution.jsx'
import useScrollReveal from '../hooks/useScrollReveal.js'
import '../styles/Search.css'

const PAGE_SIZE = 10

export default function Search() {
  const [location, setLocation] = useState('')
  const [noWebsiteOnly, setNoWebsiteOnly] = useState(false)
  const [results, setResults] = useState([])
  const [isPartial, setIsPartial] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [addressPopover, setAddressPopover] = useState(null)

  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const skipNextLookup = useRef(false)

  // Debounced location suggestions while typing.
  useEffect(() => {
    if (skipNextLookup.current) {
      skipNextLookup.current = false
      return
    }
    const text = location.trim()
    if (text.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/autocomplete?${new URLSearchParams({ text })}`, {
          signal: controller.signal,
        })
        const data = await res.json()
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : [])
        setActiveIndex(-1)
      } catch {
        // Ignore aborted/failed lookups; the user can still type freely.
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [location])

  // Close the address popover on Escape, scroll or resize.
  useEffect(() => {
    if (!addressPopover) return
    const close = () => setAddressPopover(null)
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [addressPopover])

  const showAddress = (e, business) => {
    if (!business.address) return
    if (addressPopover?.id === business.id) {
      setAddressPopover(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    setAddressPopover({
      id: business.id,
      text: business.address,
      top: rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 328)),
    })
  }

  const pickSuggestion = (value) => {
    skipNextLookup.current = true
    setLocation(value)
    setSuggestions([])
    setShowSuggestions(false)
    setActiveIndex(-1)
  }

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      pickSuggestion(suggestions[activeIndex])
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  const visibleResults = noWebsiteOnly ? results.filter((b) => !b.hasWebsite) : results

  const totalPages = Math.max(1, Math.ceil(visibleResults.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedResults = visibleResults.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  useScrollReveal([visibleResults, error, isLoading, hasSearched])

  const handleSearch = async (e) => {
    e.preventDefault()
    setShowSuggestions(false)
    setHasSearched(true)
    setIsLoading(true)
    setError('')
    setIsPartial(false)
    setPage(1)

    const params = new URLSearchParams({
      location: location.trim(),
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
        <p className="search-description">
          Search a location to see the businesses there, their categories, and which ones have no website listed in OpenStreetMap.
        </p>

        <form onSubmit={handleSearch} className="search-form">
          <div className="form-group autocomplete">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              type="text"
              placeholder="Enter city, neighborhood, or area"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value)
                setShowSuggestions(true)
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setShowSuggestions(false)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              role="combobox"
              aria-expanded={showSuggestions && location.trim().length >= 2 && suggestions.length > 0}
              aria-controls="location-suggestions"
              aria-autocomplete="list"
              required
            />
            {showSuggestions && location.trim().length >= 2 && suggestions.length > 0 && (
              <ul id="location-suggestions" className="suggestions" role="listbox">
                {suggestions.map((s, i) => (
                  <li
                    key={s}
                    role="option"
                    aria-selected={i === activeIndex}
                    className={i === activeIndex ? 'active' : ''}
                    // mousedown fires before the input's blur, so the pick isn't lost.
                    onMouseDown={(e) => {
                      e.preventDefault()
                      pickSuggestion(s)
                    }}
                  >
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-group checkbox-group">
            <input
              id="noWebsite"
              type="checkbox"
              checked={noWebsiteOnly}
              onChange={(e) => {
                setNoWebsiteOnly(e.target.checked)
                setPage(1)
              }}
            />
            <label htmlFor="noWebsite">No website listed</label>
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
              <h2>Results ({visibleResults.length})</h2>
              {isPartial && (
                <p className="partial-note">
                  Some categories could not be loaded, so this list may be incomplete. Try again in a moment.
                </p>
              )}
              <table className="results-table">
                <colgroup>
                  <col className="col-business" />
                  <col className="col-category" />
                  <col className="col-address" />
                  <col className="col-website" />
                </colgroup>
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Category</th>
                    <th>Address</th>
                    <th className="website-col">Website</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedResults.map((business) => (
                    <tr key={business.id}>
                      <td title={business.name}>
                        {business.name}
                        {business.phone && <div className="sub-text">{business.phone}</div>}
                      </td>
                      <td>{business.category || '—'}</td>
                      <td
                        className={`address${business.address ? ' clickable' : ''}`}
                        onClick={(e) => showAddress(e, business)}
                        title={business.address ? 'Click to see full address' : undefined}
                      >
                        {business.address || '—'}
                      </td>
                      <td className={`website ${business.hasWebsite ? 'has-website' : 'no-website'}`}>
                        <span className="website-badge" title={business.hasWebsite ? undefined : 'No website in OpenStreetMap. Verify with a search.'}>
                          {business.hasWebsite ? 'Yes' : 'Not listed'}
                        </span>
                        {!business.hasWebsite && (
                          <a
                            className="verify-link"
                            href={`https://www.google.com/search?q=${encodeURIComponent(`${business.name} ${business.address}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Verify
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                  {Array.from({ length: PAGE_SIZE - pagedResults.length }, (_, i) => (
                    <tr key={`filler-${i}`} className="filler-row" aria-hidden="true">
                      <td colSpan={4} />
                    </tr>
                  ))}
                </tbody>
              </table>
              {totalPages > 1 && (
                <nav className="pagination" aria-label="Results pages">
                  <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1}>
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1)
                    .map((n, i, arr) => (
                      <span key={n}>
                        {i > 0 && n - arr[i - 1] > 1 && <span className="ellipsis">…</span>}
                        <button
                          type="button"
                          className={n === currentPage ? 'active' : ''}
                          aria-current={n === currentPage ? 'page' : undefined}
                          onClick={() => setPage(n)}
                        >
                          {n}
                        </button>
                      </span>
                    ))}
                  <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages}>
                    Next
                  </button>
                </nav>
              )}
            </div>
          )}

          {!isLoading && !error && visibleResults.length === 0 && (
            <div className="no-results">
              <p>No results found. Try a different location.</p>
            </div>
          )}
        </section>
      )}

      {!hasSearched && (
        <section className="demo-info">
          <p>Enter a location to find nearby businesses with no website listed.</p>
        </section>
      )}

      {addressPopover && (
        <>
          <div className="address-backdrop" onClick={() => setAddressPopover(null)} />
          <div
            className="address-popover"
            role="dialog"
            aria-label="Full address"
            style={{ top: addressPopover.top, left: addressPopover.left }}
          >
            {addressPopover.text}
          </div>
        </>
      )}

      <Attribution />
    </div>
  )
}
