import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { HiOutlineInbox, HiOutlinePaperAirplane, HiOutlineCube, HiOutlinePlusCircle, HiOutlineShieldCheck, HiOutlineCog6Tooth, HiOutlineUserGroup } from 'react-icons/hi2';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!isAuthenticated) return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand">
          <span className="icon">🔐</span>
          <span>BlockChat</span>
        </NavLink>

        <div className="navbar-links">
          <NavLink to="/inbox" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlineInbox /> Inbox
          </NavLink>
          <NavLink to="/send" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlinePlusCircle /> Send
          </NavLink>
          <NavLink to="/sent" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlinePaperAirplane /> Sent
          </NavLink>
          <NavLink to="/groups" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlineUserGroup /> Groups
          </NavLink>
          <NavLink to="/blockchain" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlineCube /> Blockchain
          </NavLink>
          <NavLink to="/verify" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlineShieldCheck /> Verify
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>
            <HiOutlineCog6Tooth /> Settings
          </NavLink>
        </div>

        <div className="navbar-user">
          <div className="user-badge">
            <span className="avatar">
              {user?.username?.charAt(0).toUpperCase()}
            </span>
            <span>{user?.username}</span>
          </div>
          <button className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
