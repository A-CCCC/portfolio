// src/App.jsx
import { Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { page, preloadLinked } from './lib-page'
import Home from './pages/Home'
import Navbar from './components/Navbar'
import ScrollToTop from './components/ScrollToTop'
import EggCrack from './components/EggCrack'
import ThemeToggle from './components/ThemeToggle'
import DomainNotice from './components/DomainNotice'
import SiteFooter from './components/SiteFooter'
import Loads from './components/Loads'
// The front page comes with the site; every other page is fetched when it is
// needed, or ahead of time once a link to it is on the page (see lib-page).
// Each is given the addresses it is shown at, for the links that lead there.
const About = page(() => import('./pages/About'), '/about')
const Contact = page(() => import('./pages/Contact'), '/contact', '/services')
const Projects = page(() => import('./pages/Projects'), '/projects')
const ClashRoyale = page(() => import('./pages/projects/ClashRoyale'), '/projects/clash-royale')
const SkeletonBarrel = page(() => import('./pages/projects/SkeletonBarrel'), '/projects/clash-royale/skeleton-barrel')
const ElixirCollector = page(() => import('./pages/projects/ElixirCollector'), '/projects/clash-royale/elixir-collector')
const CannonCart = page(() => import('./pages/projects/CannonCart'), '/projects/clash-royale/cannon-cart')
const Mortar = page(() => import('./pages/projects/Mortar'), '/projects/clash-royale/mortar')
const Halloween = page(() => import('./pages/projects/Halloween'), '/projects/halloween')
const DarthVader = page(() => import('./pages/projects/halloween/DarthVader'), '/projects/halloween/darth-vader')
const Stormtrooper = page(() => import('./pages/projects/halloween/Stormtrooper'), '/projects/halloween/stormtrooper')
const ScoutTrooper = page(() => import('./pages/projects/halloween/ScoutTrooper'), '/projects/halloween/scout-trooper')
const Electrobinoculars = page(() => import('./pages/projects/halloween/Electrobinoculars'), '/projects/halloween/electrobinoculars')
const Lightsaber = page(() => import('./pages/projects/halloween/Lightsaber'), '/projects/halloween/lightsaber')
const Minecraft = page(() => import('./pages/projects/halloween/Minecraft'), '/projects/halloween/minecraft')
const Misc = page(() => import('./pages/projects/Misc'), '/projects/misc')
const RCCarRepair = page(() => import('./pages/projects/misc/RCCarRepair'), '/projects/misc/rc-car-repair')
const MothTrap = page(() => import('./pages/solutions/convenience/MothTrap'), '/solutions/convenience/moth-trap')
const Solutions = page(() => import('./pages/Solutions'), '/solutions')
const Accessibility = page(() => import('./pages/solutions/Accessibility'), '/solutions/accessibility')
const WheelchairStorage = page(() => import('./pages/solutions/accessibility/WheelchairStorage'), '/solutions/accessibility/wheelchair-storage')
const SmartKinesiologyTape = page(() => import('./pages/solutions/accessibility/SmartKinesiologyTape'), '/solutions/accessibility/smart-kinesiology-tape')
const Convenience = page(() => import('./pages/solutions/Convenience'), '/solutions/convenience')
const BackupCameraWiper = page(() => import('./pages/solutions/convenience/BackupCameraWiper'), '/solutions/convenience/backup-camera-wiper')
const ModularCarContainer = page(() => import('./pages/solutions/convenience/ModularCarContainer'), '/solutions/convenience/modular-car-container')
const SunglassesHolder = page(() => import('./pages/solutions/convenience/SunglassesHolder'), '/solutions/convenience/sunglasses-holder')
const CarKeyHolder = page(() => import('./pages/solutions/convenience/CarKeyHolder'), '/solutions/convenience/car-key-holder')
const KetchupExtruder = page(() => import('./pages/solutions/convenience/KetchupExtruder'), '/solutions/convenience/ketchup-extruder')
const NotFound = page(() => import('./pages/NotFound'))
// Not in the navbar: easter eggs for anyone who finds them.
const Minigames = page(() => import('./pages/Minigames'), '/minigames')
const LogRunner = page(() => import('./components/LogRunner'), '/log')
const BarrelDrop = page(() => import('./components/BarrelDrop'), '/barrel')
const SnakeGame = page(() => import('./components/SnakeGame'), '/snake')
const TanksGame = page(() => import('./components/TanksGame'), '/tanks')
const Loading = page(() => import('./pages/Loading'))

// The router's navigate, for the page transitions (page-sweep.js), which
// live outside React and once moved the page by clicking a link again —
// a link that may no longer be on the page by then
function ShareNavigate() {
  const navigate = useNavigate()
  useEffect(() => { window.__siteNavigate = navigate }, [navigate])
  return null
}

export default function App() {
  useEffect(() => { preloadLinked() }, [])
  // Under a subfolder, /solutions is really /Portfolio/solutions. Vite puts the
  // subfolder in BASE_URL at build time and the router takes it from there; at a
  // domain root it is '/' and nothing changes.
  return (
    // (A change of page is a React transition in this router, so a page still
    // being fetched leaves the one showing in place until it comes.)
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Navbar />
      <ScrollToTop />
      <ShareNavigate />
      <ThemeToggle />
      <DomainNotice />
      {/* the ways into the minigames and the tank game, cracked open (see the component) */}
      <EggCrack />
      {/* Nothing in the moment a page is still being fetched */}
      <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Home />} />
        {/* Routed either way. In public the pages say they are coming, rather
            than their tabs in the navbar leading nowhere. */}
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        {/* The same page under the name the full site gives it: what can be
            commissioned or bought, rather than just an address. */}
        <Route path="/services" element={<Contact />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/clash-royale" element={<ClashRoyale />} />
        <Route path="/projects/clash-royale/skeleton-barrel" element={<SkeletonBarrel />} />
        <Route path="/projects/clash-royale/elixir-collector" element={<ElixirCollector />} />
        <Route path="/projects/clash-royale/cannon-cart" element={<CannonCart />} />
        <Route path="/projects/clash-royale/mortar" element={<Mortar />} />
        <Route path="/projects/halloween" element={<Halloween />} />
        <Route path="/projects/halloween/darth-vader" element={<DarthVader />} />
        <Route path="/projects/halloween/stormtrooper" element={<Stormtrooper />} />
        <Route path="/projects/halloween/scout-trooper" element={<ScoutTrooper />} />
        <Route path="/projects/halloween/electrobinoculars" element={<Electrobinoculars />} />
        <Route path="/projects/halloween/lightsaber" element={<Lightsaber />} />
        <Route path="/projects/halloween/minecraft" element={<Minecraft />} />
        <Route path="/projects/misc" element={<Misc />} />
        <Route path="/projects/misc/rc-car-repair" element={<RCCarRepair />} />
        {/* Moved to the convenience solutions; the old address still finds it */}
        <Route path="/projects/misc/moth-trap" element={<Navigate to="/solutions/convenience/moth-trap" replace />} />
        {/* Where these two used to live, for anyone holding an old link */}
        <Route path="/projects/misc/halloween-helmets" element={<Navigate to="/projects/halloween/darth-vader" replace />} />
        <Route path="/projects/misc/lightsaber" element={<Navigate to="/projects/halloween/lightsaber" replace />} />
        <Route path="/solutions" element={<Solutions />} />
        <Route path="/solutions/accessibility" element={<Accessibility />} />
        <Route path="/solutions/accessibility/wheelchair-storage" element={<WheelchairStorage />} />
        <Route path="/solutions/accessibility/smart-kinesiology-tape" element={<SmartKinesiologyTape />} />
        <Route path="/solutions/convenience" element={<Convenience />} />
        <Route path="/solutions/convenience/backup-camera-wiper" element={<BackupCameraWiper />} />
        <Route path="/solutions/convenience/modular-car-container" element={<ModularCarContainer />} />
        <Route path="/solutions/convenience/sunglasses-holder" element={<SunglassesHolder />} />
        <Route path="/solutions/convenience/car-key-holder" element={<CarKeyHolder />} />
        <Route path="/solutions/convenience/ketchup-extruder" element={<KetchupExtruder />} />
        <Route path="/solutions/convenience/moth-trap" element={<MothTrap />} />
        {/* Anything unmatched — mistyped, or a page that has been removed */}
        <Route path="/minigames" element={<Loads><Minigames /></Loads>} />
        {/* (the minigames' old address) */}
        <Route path="/games" element={<Navigate to="/minigames" replace />} />
        <Route path="/log" element={<Loads><LogRunner /></Loads>} />
        <Route path="/barrel" element={<Loads><BarrelDrop /></Loads>} />
        <Route path="/snake" element={<Loads><SnakeGame /></Loads>} />
        {/* Reached only by its bubble, now and again on the home page (ProjectBubbles.jsx) */}
        <Route path="/tanks" element={<Loads><TanksGame /></Loads>} />

        {/* The same screen with nothing behind it, for anyone who finds it. */}
        <Route path="/loading" element={<Loading />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      <SiteFooter />
    </BrowserRouter>
  )
}