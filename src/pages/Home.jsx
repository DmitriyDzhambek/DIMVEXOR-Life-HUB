import Header from '../components/Header.jsx'
import Sidebar from '../components/Sidebar.jsx'
import SolarMiner from '../components/SolarMiner.jsx'
import ProjectCards from '../components/ProjectCards.jsx'
import Roadmap from '../components/Roadmap.jsx'
import Footer from '../components/Footer.jsx'

function Home() {
  return (
    <div className="app" id="top">
      <Header />

      <main className="main-layout">
        <Sidebar />

        <div className="center-column">
          <SolarMiner />
          <ProjectCards />
        </div>

        <Roadmap />
      </main>

      <Footer />
    </div>
  )
}

export default Home
