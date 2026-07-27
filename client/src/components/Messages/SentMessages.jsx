import { useState, useEffect } from 'react';
import { messageService } from '../../services/api';
import { HiOutlinePaperAirplane, HiOutlineCube, HiOutlineArrowDownTray } from 'react-icons/hi2';

const SentMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await messageService.getSent();
        setMessages(res.data.messages);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const formatTime = (ts) => {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const getStatusSteps = (msg) => {
    const s = msg.status || 'queued';
    return [
      { icon: '📤', label: 'Sent', active: true, time: msg.queuedAt },
      { icon: '📬', label: 'Delivered', active: s === 'delivered' || s === 'read', time: msg.deliveredAt },
      { icon: '👁️', label: 'Read', active: s === 'read', time: msg.readAt },
    ];
  };

  const handleDownloadProof = async (msgId) => {
    setDownloadingId(msgId);
    try {
      const res = await messageService.getProof(msgId);
      const proof = res.data.proof;

      // Create formatted JSON proof certificate
      const certificate = {
        ...proof,
        _meta: {
          type: 'BLOCKCHAIN_TIMESTAMP_PROOF',
          version: '1.0',
          application: 'BlockChat Secure Messaging',
        },
      };

      const blob = new Blob([JSON.stringify(certificate, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `blockchain_proof_${msgId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download proof:', err);
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  return (
    <div className="main-content">
      <div className="page-header">
        <h1>📤 Sent Messages</h1>
        <p>Messages you've encrypted and sent — each one is recorded on the blockchain</p>
      </div>

      {messages.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No sent messages</h3>
          <p>Messages you send will appear here with blockchain confirmation.</p>
        </div>
      ) : (
        <div className="message-list">
          {messages.map((msg) => {
            const steps = getStatusSteps(msg);
            return (
              <div key={msg.id} className="message-item">
                <div className="message-item-header">
                  <div className="message-item-sender">
                    <div className="sender-avatar" style={{ background: 'linear-gradient(135deg, #06b6d4, #6366f1)' }}>
                      {msg.receiver.username.charAt(0).toUpperCase()}
                    </div>
                    <span className="sender-name">To: {msg.receiver.username}</span>
                  </div>
                  <span className="message-item-time">{formatTime(msg.timestamp)}</span>
                </div>

                <div className="message-item-meta">
                  <span className="meta-tag chain">
                    <HiOutlineCube /> Block #{msg.blockIndex}
                  </span>
                </div>

                {/* Status Timeline */}
                <div className="status-timeline">
                  {steps.map((step, idx) => (
                    <div
                      key={step.label}
                      className={`status-step ${step.active ? 'active' : 'inactive'}`}
                      title={step.time ? `${step.label}: ${formatTime(step.time)}` : `${step.label}: Pending`}
                    >
                      <span className="status-step-icon">{step.icon}</span>
                      <span className="status-step-label">{step.label}</span>
                      {step.active && step.time && (
                        <span className="status-step-time">{formatTime(step.time)}</span>
                      )}
                      {idx < steps.length - 1 && (
                        <span className={`status-step-line ${step.active ? 'active' : ''}`} />
                      )}
                    </div>
                  ))}
                </div>

                {/* Hash + Download Proof */}
                <div style={{ marginTop: '8px', display: 'flex', alignItems: 'flex-end', gap: '12px' }}>
                  <div className="block-field" style={{ flex: 1 }}>
                    <span className="field-label">Message Hash</span>
                    <span className="field-value">{msg.messageHash}</span>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDownloadProof(msg.id)}
                    disabled={downloadingId === msg.id}
                    style={{ flexShrink: 0 }}
                  >
                    <HiOutlineArrowDownTray />
                    {downloadingId === msg.id ? 'Downloading...' : 'Download Proof'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SentMessages;
