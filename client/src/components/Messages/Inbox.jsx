import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { messageService } from '../../services/api';
import { HiOutlineLockClosed, HiOutlineShieldCheck, HiOutlineCube, HiOutlineFire } from 'react-icons/hi2';

const Inbox = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [decryptingId, setDecryptingId] = useState(null);
  const [password, setPassword] = useState('');
  const [decryptedMessages, setDecryptedMessages] = useState({});
  const [decryptError, setDecryptError] = useState('');
  const [now, setNow] = useState(Date.now());
  const navigate = useNavigate();

  // Tick every second for countdown timers
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchInbox();
  }, []);

  const fetchInbox = async () => {
    try {
      // Auto-deliver queued messages when recipient opens inbox
      await messageService.deliver();
      const res = await messageService.getInbox();
      setMessages(res.data.messages);
    } catch (err) {
      setError('Failed to load inbox');
    } finally {
      setLoading(false);
    }
  };

  const handleDecrypt = async (msgId) => {
    if (!password.trim()) return;
    setDecryptError('');
    try {
      const res = await messageService.decrypt(msgId, password);
      setDecryptedMessages((prev) => ({
        ...prev,
        [msgId]: res.data,
      }));
      // Mark as read
      try { await messageService.markRead(msgId); } catch {}
      // Update local message status to 'read'
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, status: 'read', isRead: true, readAt: new Date().toISOString() } : m))
      );
      setDecryptingId(null);
      setPassword('');
    } catch (err) {
      setDecryptError(err.response?.data?.error || 'Decryption failed');
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const getStatusInfo = (msg) => {
    const s = msg.status || 'queued';
    if (s === 'read') return { icon: '👁️', label: 'Read', cls: 'verified' };
    if (s === 'delivered') return { icon: '📬', label: 'Delivered', cls: 'chain' };
    return { icon: '📤', label: 'Queued', cls: 'encrypted' };
  };

  const formatCountdown = (expiresAt) => {
    const remaining = new Date(expiresAt).getTime() - now;
    if (remaining <= 0) return 'Expired';

    const hours = Math.floor(remaining / 3600000);
    const mins = Math.floor((remaining % 3600000) / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return `${days}d ${remHours}h ${mins}m`;
    }
    return `${hours}h ${mins}m ${secs}s`;
  };

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  return (
    <div className="main-content">
      <div className="page-header">
        <h1>📥 Inbox</h1>
        <p>Your encrypted messages — enter your password to decrypt and verify</p>
      </div>

      {error && <div className="alert alert-error">⚠️ {error}</div>}

      {messages.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No messages yet</h3>
          <p>When someone sends you an encrypted message, it will appear here.</p>
        </div>
      ) : (
        <div className="message-list">
          {messages.map((msg) => {
            const statusInfo = getStatusInfo(msg);
            const isDestroyed = msg.isDestroyed;
            const hasExpiry = msg.expiresAt && !isDestroyed;
            const expiryRemaining = hasExpiry ? new Date(msg.expiresAt).getTime() - now : null;
            const isExpired = expiryRemaining !== null && expiryRemaining <= 0;

            // Destroyed message — tombstone card
            if (isDestroyed) {
              return (
                <div key={msg.id} className="message-item" style={{
                  opacity: 0.55,
                  background: 'var(--bg-secondary)',
                  borderLeft: '3px solid var(--accent-warning)',
                }}>
                  <div className="message-item-header">
                    <div className="message-item-sender">
                      <div className="sender-avatar" style={{ background: msg.isAnonymous ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)' : 'linear-gradient(135deg, #6b7280, #4b5563)' }}>
                        {msg.isAnonymous ? '👤' : msg.sender.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="sender-name">{msg.isAnonymous ? '👤 Anonymous User' : msg.sender.username}</span>
                        {msg.isAnonymous && msg.anonymousSenderId && (
                          <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                            {msg.senderDisplay || 'anon_' + msg.anonymousSenderId.substring(0, 8)}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="message-item-time">{formatTime(msg.timestamp)}</span>
                  </div>

                  <div style={{
                    marginTop: '12px',
                    padding: '16px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>🔥</div>
                    <div style={{ fontWeight: 600, color: 'var(--accent-warning)', marginBottom: '4px' }}>
                      This message was permanently destroyed
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Destroyed at: {formatTime(msg.destroyedAt)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'monospace' }}>
                      Block: {msg.blockchainHash?.substring(0, 24)}...
                    </div>
                  </div>
                </div>
              );
            }

            return (
            <div key={msg.id} className={`message-item ${!msg.isRead && !decryptedMessages[msg.id] ? 'unread' : ''}`}>
              <div className="message-item-header">
                <div className="message-item-sender">
                  <div className="sender-avatar" style={msg.isAnonymous ? { background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' } : {}}>
                    {msg.isAnonymous ? '👤' : msg.sender.username.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="sender-name">{msg.isAnonymous ? '👤 Anonymous User' : msg.sender.username}</span>
                    {msg.isAnonymous && msg.anonymousSenderId && (
                      <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                        {msg.senderDisplay || 'anon_' + msg.anonymousSenderId.substring(0, 8)}
                      </span>
                    )}
                  </div>
                </div>
                <span className="message-item-time">{formatTime(msg.timestamp)}</span>
              </div>

              <div className="message-item-meta">
                <span className="meta-tag encrypted">
                  <HiOutlineLockClosed /> Encrypted
                </span>
                <span className="meta-tag chain">
                  <HiOutlineCube /> Block #{msg.blockIndex}
                </span>
                <span className={`meta-tag ${statusInfo.cls}`} title={
                  msg.deliveredAt ? `Delivered: ${formatTime(msg.deliveredAt)}` : ''
                }>
                  {statusInfo.icon} {statusInfo.label}
                </span>

                {/* Live countdown for expiring messages */}
                {hasExpiry && !isExpired && (
                  <span className="meta-tag" style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    color: '#ef4444',
                    fontWeight: 600,
                    animation: 'pulse 2s infinite',
                  }}>
                    <HiOutlineFire /> Expires in {formatCountdown(msg.expiresAt)}
                  </span>
                )}
                {hasExpiry && isExpired && (
                  <span className="meta-tag" style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    color: '#ef4444',
                  }}>
                    🔥 Expired — awaiting destruction
                  </span>
                )}
              </div>

              {/* Decrypt Button or Decrypted Content */}
              {decryptedMessages[msg.id] ? (
                <div className="decrypted-view">
                  <div className="content">{decryptedMessages[msg.id].message.content}</div>
                  <div className="verification-result">
                    <div className={`verify-item ${decryptedMessages[msg.id].verification.integrityCheck ? 'pass' : 'fail'}`}>
                      <HiOutlineShieldCheck />
                      Integrity: {decryptedMessages[msg.id].verification.integrityCheck ? 'PASSED' : 'FAILED'}
                    </div>
                    <div className={`verify-item ${decryptedMessages[msg.id].verification.signatureCheck ? 'pass' : 'fail'}`}>
                      <HiOutlineShieldCheck />
                      Signature: {decryptedMessages[msg.id].verification.signatureCheck ? 'VERIFIED' : 'FORGED'}
                    </div>
                    <div className={`verify-item ${decryptedMessages[msg.id].verification.blockchainCheck ? 'pass' : 'fail'}`}>
                      <HiOutlineCube />
                      Blockchain: {decryptedMessages[msg.id].verification.blockchainCheck ? 'CONFIRMED' : 'MISMATCH'}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '12px' }}>
                  {decryptingId === msg.id ? (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', flexDirection: 'column' }}>
                      {decryptError && <div className="alert alert-error" style={{ marginBottom: '4px', width: '100%' }}>⚠️ {decryptError}</div>}
                      <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                        <input
                          type="password"
                          className="form-input"
                          placeholder="Enter your password to decrypt"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleDecrypt(msg.id)}
                          style={{ flex: 1 }}
                          autoFocus
                        />
                        <button className="btn btn-primary btn-sm" onClick={() => handleDecrypt(msg.id)}>
                          Decrypt
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => { setDecryptingId(null); setPassword(''); setDecryptError(''); }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => { setDecryptingId(msg.id); setDecryptError(''); }}
                    >
                      <HiOutlineLockClosed /> Decrypt & Verify
                    </button>
                  )}
                </div>
              )}
            </div>
          );
          })}
        </div>
      )}
    </div>
  );
};

export default Inbox;
