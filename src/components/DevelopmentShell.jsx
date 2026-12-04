import Footer from './Footer.jsx'
import Header from './Header.jsx'
import HomeNavigation from './HomeNavigation.jsx'

function DevelopmentShell({ children }) {
  return (
    <div className="modern-home portal-page" id="top">
      <div className="site-bar">
        <Header />
        <HomeNavigation />
      </div>
      {children}
      <Footer />
    </div>
  )
}

export default DevelopmentShell
