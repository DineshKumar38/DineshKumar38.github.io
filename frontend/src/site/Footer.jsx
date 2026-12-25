export default function Footer({ profile }) {
  return (
    <footer className="site-footer">
      <div className="wrap foot">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <a href="#home">Back to top ↑</a>
      </div>
    </footer>
  )
}
