import { useState, useEffect } from 'react';
import { keyService, messageService, anonymousService } from '../../services/api';
import {
  HiOutlinePaperAirplane, HiOutlineLockClosed, HiOutlineCheckCircle,
  HiOutlineFire, HiOutlineEyeSlash, HiOutlineXMark,
} from 'react-icons/hi2';

const SendMessage = () => {
  const [users, setUsers] = useState([]);
  const [receiverID, setReceiverID] = useState('');
  const [content, setContent] = useState('');
  const [password, setPassword] = useState('');
  const [ttl, setTtl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  // Anonymous mode
  const [anonymousMode, setAnonymousMode] = useState(false);
  const [anonymousId, setAnonymousId] = useState(localStorage.getItem('anonymousId') || '');
  const [showAnonSetup, setShowAnonSetup] = useState(false);
  const [anonSecret, setAnonSecret] = useState('');
  const [anonSetupLoading, setAnonSetupLoading] = useState(false);
  const [anonSetupError, setAnonSetupError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await keyService.getUsers();
      setUsers(res.data.users);
    } catch (err) {
      setError('Failed to load users');
    }
  };

  const handleAnonToggle = () => {
    if (!anonymousMode && !anonymousId) {
      // Need to set up anonymous identity first
      setShowAnonSetup(true);
    } else {
      setAnonymousMode(!anonymousMode);
    }
  };

  const handleAnonSetup = async () => {
    if (!anonSecret.trim() || anonSecret.trim().length < 6) {
      return setAnonSetupError('Secret must be at least 6 characters');
    }
    setAnonSetupError('');
    setAnonSetupLoading(true);
    try {
      const res = await anonymousService.register(anonSecret.trim());
      const id = res.data.anonymousId;
      localStorage.setItem('anonymousId', id);
      localStorage.setItem('anonSecret', anonSecret.trim());
      setAnonymousId(id);
      setAnonymousMode(true);
      setShowAnonSetup(false);
      setAnonSecret('');
    } catch (err) {
      setAnonSetupError(err.response?.data?.error || 'Failed to create anonymous identity');
    } finally {
      setAnonSetupLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(null);

    if (!receiverID || !content.trim()) {
      return setError('Recipient and message are required');
    }

    if (!anonymousMode && !password) {
      return setError('Password is required for non-anonymous messages');
    }

    setLoading(true);
    try {
      let res;
      if (anonymousMode) {
        const secret = localStorage.getItem('anonSecret');
        if (!secret) {
          setLoading(false);
          return setError('Anonymous secret not found. Please set up anonymous mode again.');
        }
        res = await anonymousService.send({
          receiverID,
          content,
          secret,
          anonymousId,
        });
      } else {
        const payload = { receiverID, content, password };
        if (ttl) payload.ttl = ttl;
        res = await messageService.send(payload);
      }
      setSuccess(res.data.message);
      setContent('');
      setReceiverID('');
      setPassword('');
      setTtl('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  const getTtlLabel = (val) => {
    const map = { '1h': '1 Hour', '24h': '24 Hours', '7d': '7 Days' };
    return map[val] || 'Never';
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <h1>✉️ Send Message</h1>
        <p>Compose an encrypted message — it will be signed, hashed, and recorded on the blockchain</p>
      </div>

      {error && <div className="alert alert-error">⚠️ {error}</div>}

      {success && (
        <div className="alert alert-success">
          <HiOutlineCheckCircle />
          Message sent{anonymousMode ? ' anonymously' : ''}! Recorded on Block #{success.blockIndex} (Hash: {success.blockHash?.substring(0, 16)}...)
          {success.expiresAt && (
            <span style={{ marginLeft: '8px', color: 'var(--accent-warning)' }}>
              🔥 Self-destructs at {new Date(success.expiresAt).toLocaleString()}
            </span>
          )}
        </div>
      )}

      <div className="send-form-card">
        <form onSubmit={handleSend}>
          {/* Anonymous Mode Toggle */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 16px', marginBottom: '1rem',
            background: anonymousMode ? 'rgba(139, 92, 246, 0.1)' : 'var(--bg-input)',
            borderRadius: 'var(--radius-sm)',
            border: `1px solid ${anonymousMode ? 'rgba(139, 92, 246, 0.3)' : 'var(--border-subtle)'}`,
            transition: 'all 0.2s ease',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HiOutlineEyeSlash style={{ color: anonymousMode ? '#8b5cf6' : 'var(--text-muted)' }} />
              <span style={{ fontWeight: 600, color: anonymousMode ? '#8b5cf6' : 'var(--text-secondary)' }}>
                Anonymous Mode
              </span>
              {anonymousMode && anonymousId && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                  Sending as 👤 anon_{anonymousId.substring(0, 8)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleAnonToggle}
              style={{
                padding: '4px 12px', borderRadius: '12px', cursor: 'pointer',
                border: 'none', fontSize: '0.75rem', fontWeight: 600,
                background: anonymousMode ? '#8b5cf6' : 'var(--bg-tertiary)',
                color: anonymousMode ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.2s ease',
              }}
            >
              {anonymousMode ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="form-group">
            <label htmlFor="send-recipient">Recipient</label>
            <select
              id="send-recipient"
              className="form-input"
              value={receiverID}
              onChange={(e) => setReceiverID(e.target.value)}
              required
            >
              <option value="">Select a user...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="send-message">Message</label>
            <textarea
              id="send-message"
              className="form-input"
              placeholder="Type your message here... It will be encrypted with the recipient's public key."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          {/* TTL dropdown — only for non-anonymous messages */}
          {!anonymousMode && (
            <div className="form-group">
              <label htmlFor="send-ttl">
                <HiOutlineFire style={{ verticalAlign: 'middle', marginRight: '4px', color: 'var(--accent-warning)' }} />
                Message Expiry
              </label>
              <select
                id="send-ttl"
                className="form-input"
                value={ttl}
                onChange={(e) => setTtl(e.target.value)}
              >
                <option value="">Never (permanent)</option>
                <option value="1h">🔥 1 Hour</option>
                <option value="24h">🔥 24 Hours</option>
                <option value="7d">🔥 7 Days</option>
              </select>
              {ttl && (
                <span style={{ fontSize: '0.75rem', color: 'var(--accent-warning)', marginTop: '4px', display: 'block' }}>
                  ⚠️ This message will self-destruct after {getTtlLabel(ttl)}.
                </span>
              )}
            </div>
          )}

          {/* Password — only for non-anonymous */}
          {!anonymousMode && (
            <div className="form-group">
              <label htmlFor="send-password">Your Password</label>
              <input
                id="send-password"
                type="password"
                className="form-input"
                placeholder="Required to sign the message with your private key"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={!anonymousMode}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '1rem', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            {anonymousMode ? (
              <>
                <HiOutlineEyeSlash style={{ color: '#8b5cf6', flexShrink: 0 }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Your identity will be hidden using a zero-knowledge commitment scheme. The message will be encrypted but your sender ID will not be attached.
                </span>
              </>
            ) : (
              <>
                <HiOutlineLockClosed style={{ color: 'var(--accent-secondary)', flexShrink: 0 }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Your message will be encrypted with RSA + AES, signed with your private key, and the hash will be permanently recorded on the blockchain.
                </span>
              </>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            <HiOutlinePaperAirplane />
            {loading
              ? (anonymousMode ? 'Sending Anonymously...' : 'Encrypting & Mining Block...')
              : (anonymousMode ? 'Send Anonymous Message' : 'Send Encrypted Message')
            }
          </button>
        </form>
      </div>

      {/* Anonymous Setup Modal */}
      {showAnonSetup && (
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
                <HiOutlineEyeSlash style={{ color: '#8b5cf6' }} /> Set Up Anonymous Identity
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowAnonSetup(false)}>
                <HiOutlineXMark />
              </button>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Enter a secret passphrase to create your anonymous identity. This uses a zero-knowledge commitment scheme —
              your identity is mathematically proven without revealing who you are.
            </p>

            {anonSetupError && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠️ {anonSetupError}</div>
            )}

            <div className="form-group">
              <label>Secret Passphrase (minimum 6 characters)</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter a secret you will remember"
                value={anonSecret}
                onChange={(e) => setAnonSecret(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAnonSetup()}
                autoFocus
              />
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                ⚠️ Keep this secret safe! You need it every time you send an anonymous message.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={handleAnonSetup} disabled={anonSetupLoading} style={{ flex: 1 }}>
                {anonSetupLoading ? 'Creating Identity...' : 'Create Anonymous Identity'}
              </button>
              <button className="btn btn-secondary" onClick={() => setShowAnonSetup(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SendMessage;
