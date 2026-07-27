import { useState, useEffect } from 'react';
import { groupService, keyService } from '../../services/api';
import { HiOutlineXMark, HiOutlineUserGroup, HiOutlineShieldCheck } from 'react-icons/hi2';

const CreateGroupModal = ({ onClose, onSuccess }) => {
  const [name, setName] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await keyService.getUsers();
      setAllUsers(res.data.users);
    } catch (err) {
      setError('Failed to load users');
    }
  };

  const handleToggleMember = (userId) => {
    if (selectedMembers.includes(userId)) {
      setSelectedMembers(selectedMembers.filter((id) => id !== userId));
    } else {
      setSelectedMembers([...selectedMembers, userId]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Group name is required');
    if (selectedMembers.length === 0) return setError('Select at least one member');

    setLoading(true);
    setError('');
    try {
      await groupService.createGroup({ name, memberIds: selectedMembers });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: 'var(--bg-primary)', borderRadius: 'var(--radius-lg)',
        padding: '2rem', width: '100%', maxWidth: '500px',
        border: '1px solid var(--border-subtle)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HiOutlineUserGroup style={{ color: 'var(--accent-primary)' }} /> Create Group
          </h2>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            <HiOutlineXMark />
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠️ {error}</div>}

        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '1.5rem', padding: '12px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <HiOutlineShieldCheck style={{ color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Creating a group automatically generates a secure AES-256 group key. This key is then encrypted with each member's public RSA key so only they can decrypt group messages.
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Group Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="E.g., Project Alpha Secure Chat"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label>Select Members ({selectedMembers.length} selected)</label>
            <div style={{
              maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)', background: 'var(--bg-input)'
            }}>
              {allUsers.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>No other users available</div>
              ) : (
                allUsers.map((u) => (
                  <label key={u.id} style={{
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px',
                    borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer',
                    background: selectedMembers.includes(u.id) ? 'rgba(14, 165, 233, 0.1)' : 'transparent',
                  }}>
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(u.id)}
                      onChange={() => handleToggleMember(u.id)}
                      style={{ accentColor: 'var(--accent-primary)' }}
                    />
                    <div>
                      <div style={{ fontWeight: 500 }}>{u.username}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email}</div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1 }}>
              {loading ? 'Creating Group & Keys...' : 'Create Group'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupModal;
