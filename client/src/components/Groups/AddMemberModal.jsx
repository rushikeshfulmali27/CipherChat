import { useState, useEffect } from 'react';
import { groupService, keyService } from '../../services/api';
import { HiOutlineXMark, HiOutlineUserPlus, HiOutlineShieldCheck, HiOutlineLockClosed } from 'react-icons/hi2';

const AddMemberModal = ({ groupId, currentMembers, onClose, onSuccess }) => {
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [role, setRole] = useState('member');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await keyService.getUsers();
      // Filter out users who are already in the group
      const currentMemberIds = currentMembers.map(m => m.userId);
      const availableUsers = res.data.users.filter(u => !currentMemberIds.includes(u.id));
      setAllUsers(availableUsers);
    } catch (err) {
      setError('Failed to load users');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUser) return setError('Please select a user');
    if (!password) return setError('Your password is required to decrypt the group key');

    setLoading(true);
    setError('');
    try {
      await groupService.addMember(groupId, { userId: selectedUser, role, password });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add member');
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
            <HiOutlineUserPlus style={{ color: 'var(--accent-primary)' }} /> Add Member
          </h2>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            <HiOutlineXMark />
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠️ {error}</div>}

        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '1.5rem', padding: '12px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <HiOutlineShieldCheck style={{ color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Adding a member requires your password. The system will decrypt the group AES key using your private key, and securely re-encrypt it with the new member's public key.
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select User</label>
            <select
              className="form-input"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              required
            >
              <option value="">Select a user...</option>
              {allUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.username} ({u.email})</option>
              ))}
            </select>
            {allUsers.length === 0 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--accent-warning)', marginTop: '4px', display: 'block' }}>
                No more users available to add.
              </span>
            )}
          </div>

          <div className="form-group">
            <label>Role</label>
            <select
              className="form-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="member">Member (can send & view messages)</option>
              <option value="viewer">Viewer (can only view messages)</option>
              <option value="admin">Admin (can manage members & send/view)</option>
            </select>
          </div>

          <div className="form-group">
            <label>Your Password</label>
            <div style={{ position: 'relative' }}>
              <HiOutlineLockClosed style={{ position: 'absolute', top: '12px', left: '12px', color: 'var(--text-muted)' }} />
              <input
                type="password"
                className="form-input"
                style={{ paddingLeft: '36px' }}
                placeholder="Required to access the group key"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading || allUsers.length === 0} style={{ flex: 1 }}>
              {loading ? 'Encrypting Key & Adding...' : 'Add Member'}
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

export default AddMemberModal;
