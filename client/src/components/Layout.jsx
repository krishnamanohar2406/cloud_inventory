import { NavLink, Outlet } from 'react-router-dom';

function Layout() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/" end>
          <span className="brand-mark">C</span>
          <span>CloudInventory</span>
        </NavLink>
        <nav className="navigation" aria-label="Main navigation">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/resources">Resources</NavLink>
        </nav>
        <NavLink className="button button-primary topbar-action" to="/resources/new">
          Add resource
        </NavLink>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
