import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { groupService } from '../../services/api';
import { HiOutlineUserGroup, HiOutlinePlusCircle, HiOutlineClock } from 'react-icons/hi2';
import CreateGroupModal from './CreateGroupModal';

const GroupList = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      const res = await groupService.getMyGroups();
      setGroups(res.data.groups);
    } catch (err) {
      setError('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  const handleGroupCreated = () => {
    setShowCreateModal(false);
    fetchGroups();
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="meta-tag pass">Admin</span>;
      case 'member':
        return <span className="meta-tag chain">Member</span>;
      case 'viewer':
        return <span className="meta-tag encrypted">Viewer</span>;
      default:
        return null;
    }
  };

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  return (
    <div className="main-content">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>👥 My Groups</h1>
          <p>Collaborate securely with group-shared AES encryption keys</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <HiOutlinePlusCircle /> Create Group
        </button>
      </div>

      {error && <div className="alert alert-error">⚠️ {error}</div>}

      {groups.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>No groups yet</h3>
          <p>Create a new group to start secure multi-party communication.</p>
          <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>
            Create Group
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
          {groups.map((g) => (
            <div
              key={g.id}
              className="send-form-card"
              style={{ cursor: 'pointer', transition: 'transform 0.2s ease', border: '1px solid var(--border-subtle)' }}
              onClick={() => navigate(`/groups/${g.id}`)}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HiOutlineUserGroup style={{ color: 'var(--accent-primary)' }} />
                  {g.name}
                </h3>
                {getRoleBadge(g.myRole)}
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Created By:</span>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{g.createdBy}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Members:</span>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{g.memberCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Created:</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <HiOutlineClock /> {new Date(g.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateGroupModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleGroupCreated}
        />
      )}
    </div>
  );
};

export default GroupList;
