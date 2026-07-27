import { useState, useEffect } from 'react';
import { keyService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  HiOutlineKey,
  HiOutlineShieldCheck,
  HiOutlineArrowPath,
  HiOutlineCube,
  HiOutlineXMark,
} from 'react-icons/hi2';

const Settings = () => {
  const { user } = useAuth();
  const [currentFingerprint, setCurrentFingerprint] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRotateModal, setShowRotateModal] = useState(false);
  const [rotatePassword, setRotatePassword] = useState('');
  const [rotating, setRotating] = useState(false);
  const [rotateError, setRotateError] = useState('');
  const [rotateSuccess, setRotateSuccess] = useState(null);

  useEffect(() => {
    fetchKeyInfo();
  }, []);

  const fetchKeyInfo = async () => {
    try {
      const res = await keyService.getMyHistory();
      setCurrentFingerprint(res.data.currentFingerprint);
      setHistory(res.data.history);
    } catch (err) {
      console.error('Failed to load key info:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRotateKeys = async () => {
    if (!rotatePassword.trim()) return;
    setRotateError('');
    setRotating(true);
    try {
      const res = await keyService.rotateKeys(rotatePassword);
      setRotateSuccess(res.data.rotation);
      setShowRotateModal(false);
      setRotatePassword('');
      // Refresh key info
      await fetchKeyInfo();
    } catch (err) {
      setRotateError(err.response?.data?.error || 'Key rotation failed');
    } finally {
      setRotating(false);
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  return (
    <div className="main-content">
      <div className="page-header">
        <h1>⚙️ Settings</h1>
        <p>Manage your security keys and account settings</p>
      </div>

      {rotateSuccess && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <HiOutlineShieldCheck /> Keys rotated successfully! New fingerprint: {rotateSuccess.newFingerprint?.substring(0, 16)}... (Block #{rotateSuccess.blockIndex})
        </div>
      )}

      {/* Security Section */}
      <div className="send-form-card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ marginBottom: '1rem' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <HiOutlineKey style={{ color: 'var(--accent-primary)' }} /> Security
          </h2>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => { setShowRotateModal(true); setRotateError(''); setRotateSuccess(null); }}
          >
            <HiOutlineArrowPath /> Rotate My Keys
          </button>
        </div>

        {/* Current Key Info */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '1rem' }}>
          <div className="block-field">
            <span className="field-label">Current Key Fingerprint (SHA-256)</span>
            <span className="field-value" style={{ fontSize: '0.75rem' }}>{currentFingerprint}</span>
          </div>
          <div className="block-field">
            <span className="field-label">Last Rotated</span>
            <span className="field-value">
              {history.length > 0 ? formatTime(history[0].revokedAt) : 'Never — using original keys'}
            </span>
          </div>
        </div>

        <div className="block-field" style={{ marginBottom: '1rem' }}>
          <span className="field-label">Total Key Rotations</span>
          <span className="field-value">{history.length}</span>
        </div>

        {/* Key History Table */}
        {history.length > 0 && (
          <div>
            <h3 style={{ fontSize: '0.9rem', marginBottom: '8px', color: 'var(--text-secondary)' }}>
              Key Revocation History
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.8rem',
              }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '8px', textAlign: 'left', color: 'var(--text-muted)' }}>Revoked Fingerprint</th>
                    <th style={{ padding: '8px', textAlign: 'left', color: 'var(--text-muted)' }}>Reason</th>
                    <th style={{ padding: '8px', textAlign: 'left', color: 'var(--text-muted)' }}>Date</th>
                    <th style={{ padding: '8px', textAlign: 'left', color: 'var(--text-muted)' }}>Block</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px', fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                        {h.revokedKeyFingerprint?.substring(0, 16)}...
                      </td>
                      <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{h.reason}</td>
                      <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{formatTime(h.revokedAt)}</td>
                      <td style={{ padding: '8px' }}>
                        <span className="meta-tag chain" style={{ fontSize: '0.7rem' }}>
                          <HiOutlineCube /> #{h.blockIndex}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Account Info */}
      <div className="send-form-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
          👤 Account
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="block-field">
            <span className="field-label">Username</span>
            <span className="field-value">{user?.username}</span>
          </div>
          <div className="block-field">
            <span className="field-label">Email</span>
            <span className="field-value">{user?.email}</span>
          </div>
        </div>
      </div>

      {/* Rotate Modal */}
      {showRotateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{
            background: 'var(--bg-primary)', borderRadius: 'var(--radius-lg)',
            padding: '2rem', width: '100%', maxWidth: '460px',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HiOutlineArrowPath style={{ color: 'var(--accent-primary)' }} /> Rotate Keys
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowRotateModal(false)}>
                <HiOutlineXMark />
              </button>
            </div>

            <div className="alert alert-error" style={{ marginBottom: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
              ⚠️ <strong>Warning:</strong> Rotating your keys will generate a new RSA key pair. Your old key will be revoked and recorded on the blockchain. Messages encrypted with your old key may not be decryptable after rotation.
            </div>

            {rotateError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                ⚠️ {rotateError}
              </div>
            )}

            <div className="form-group">
              <label>Enter your password to confirm</label>
              <input
                type="password"
                className="form-input"
                placeholder="Your account password"
                value={rotatePassword}
                onChange={(e) => setRotatePassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRotateKeys()}
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={handleRotateKeys} disabled={rotating} style={{ flex: 1 }}>
                <HiOutlineKey />
                {rotating ? 'Rotating & Mining Block...' : 'Confirm Key Rotation'}
              </button>
              <button className="btn btn-secondary" onClick={() => setShowRotateModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
