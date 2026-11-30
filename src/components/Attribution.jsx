// Credit required by Geoapify and by the OpenStreetMap license (ODbL).
export default function Attribution() {
  return (
    <p className="attribution">
      Business data ©{' '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
        OpenStreetMap contributors
      </a>
      {' · '}
      Powered by{' '}
      <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">
        Geoapify
      </a>
    </p>
  )
}
