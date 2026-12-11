import { Outlet } from 'react-router-dom';
import Footer from './Footer';
import Navbar from './Navbar';

const Layout = () => (
  <div className="app-shell">
    <Navbar />
    <main className="site-main">
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default Layout;
