import { Link } from 'react-router-dom'
import Attribution from '../components/Attribution.jsx'
import '../styles/Home.css'

export default function Home() {
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <h1>Find businesses that don't have a website.</h1>
          <p className="hero-description">Discover local businesses with no website listed, so you can find potential web-design clients faster.</p>
          <Link to="/search" className="cta-primary">Start finding businesses</Link>
          <p className="hero-tagline">Search by location • See each business's category • Spot who has no website</p>
        </div>
      </section>

      <section id="how-it-works" className="how-it-works">
        <h2>How it works</h2>
        <div className="steps">
          <div className="step">
            <div className="step-number">1</div>
            <h3>Choose a location</h3>
            <p>Enter a city, neighborhood, or area.</p>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <h3>We check nearby categories</h3>
            <p>Restaurants, salons, dentists, gyms, cafes, bakeries, pet stores, and florists.</p>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <h3>Find opportunities</h3>
            <p>Get a simple list with each business's category, address, and website status.</p>
          </div>
        </div>
      </section>


      <section className="benefits">
        <h2>Stop searching maps manually.</h2>
        <p>Instead of opening hundreds of listings one by one, quickly spot the businesses that already have customers but no website.</p>
      </section>


      <section className="cta-section">
        <h2>Ready to find your first leads?</h2>
        <p>Find businesses without websites in your area.</p>
        <Link to="/search" className="cta-primary">Find businesses</Link>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>© NoWebRadar</p>
        <Attribution />
      </footer>
    </div>
  )
}
