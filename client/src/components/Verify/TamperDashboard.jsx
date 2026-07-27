import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { verifyService } from '../../services/api';
import {
  HiOutlineShieldCheck,
  HiOutlineShieldExclamation,
  HiOutlineFingerPrint,
  HiOutlineCube,
  HiOutlineLink,
  HiOutlineClipboardDocument,
  HiOutlineMagnifyingGlass,
} from 'react-icons/hi2';

const TamperDashboard = () => {
  const { messageId: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const publicMode = searchParams.get('mode') === 'public';

  const [messageId, setMessageId] = useState(paramId || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Auto-verify if messageId is in URL
  useEffect(() => {
    if (paramId) {
      handleVerify(paramId);
    }
  }, [paramId]);

  const handleVerify = async (id) => {
    const targetId = id || messageId;
    if (!targetId.trim()) {
      return setError('Please enter a Message ID');
    }

    setError('');
    setLoading(true);
    setResult(null);

    try {
      let res;
      if (publicMode) {
        res = await verifyService.verifyPublic(targetId);
      } else {
        res = await verifyService.verify(targetId);
      }
      setResult(res.data.verification);
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Message not found. Check the Message ID and try again.');
      } else if (err.response?.status === 401) {
        // Try public mode as fallback
        try {
          const pubRes = await verifyService.verifyPublic(targetId);
          setResult(pubRes.data.verification);
        } catch {
          setError('Verification failed. Please log in or check the Message ID.');
        }
      } else {
        setError(err.response?.data?.error || 'Verification failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    const link = `${window.location.origin}/verify/${result?.messageId || messageId}?mode=public`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (ts) => {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <h1>🛡️ Tamper Evidence Dashboard</h1>
        <p>
          Verify any message's integrity against the blockchain — without
          reading its content
        </p>
      </div>

      {/* Search Bar */}
      <div className="verify-search-card">
        <div className="verify-search-inner">
          <HiOutlineMagnifyingGlass className="verify-search-icon" />
          <input
            id="verify-message-id"
            type="text"
            className="verify-search-input"
            placeholder="Paste a Message ID to verify..."
            value={messageId}
            onChange={(e) => setMessageId(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
          />
          <button
            className="btn btn-primary"
            onClick={() => handleVerify()}
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          ⚠️ {error}
        </div>
      )}

      {/* Verification Results */}
      {result && (
        <div className="verify-results" style={{ marginTop: '1.5rem' }}>
          {/* Overall Status Banner */}
          <div
            className={`verify-status-banner ${
              result.integrityStatus === 'VERIFIED' ? 'verified' : 'tampered'
            }`}
          >
            {result.integrityStatus === 'VERIFIED' ? (
              <>
                <HiOutlineShieldCheck className="verify-status-icon" />
                <div>
                  <h2>✅ Message Integrity VERIFIED</h2>
                  <p>
                    This message has not been tampered with. All cryptographic
                    checks passed.
                  </p>
                </div>
              </>
            ) : (
              <>
                <HiOutlineShieldExclamation className="verify-status-icon" />
                <div>
                  <h2>🚨 TAMPERING DETECTED</h2>
                  <p>
                    One or more integrity checks failed. This message may have
                    been altered.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Three Verification Cards */}
          <div className="verify-cards-grid">
            {/* Hash Match Card */}
            <div
              className={`verify-check-card ${
                result.hashMatch ? 'pass' : 'fail'
              }`}
            >
              <div className="verify-check-icon-wrap">
                <HiOutlineFingerPrint />
              </div>
              <h3>Hash Match</h3>
              <p className="verify-check-status">
                {result.hashMatch ? '✓ PASSED' : '✗ FAILED'}
              </p>
              <p className="verify-check-desc">
                {result.hashMatch
                  ? 'The SHA-256 hash stored in MongoDB matches the hash recorded on the blockchain.'
                  : 'Hash mismatch detected — the off-chain message data has been altered since it was recorded on the blockchain.'}
              </p>
            </div>

            {/* Chain Valid Card */}
            <div
              className={`verify-check-card ${
                result.chainValid ? 'pass' : 'fail'
              }`}
            >
              <div className="verify-check-icon-wrap">
                <HiOutlineCube />
              </div>
              <h3>Chain Integrity</h3>
              <p className="verify-check-status">
                {result.chainValid ? '✓ PASSED' : '✗ FAILED'}
              </p>
              <p className="verify-check-desc">
                {result.chainValid
                  ? 'The entire blockchain is intact — no blocks have been altered or removed.'
                  : 'The blockchain has been tampered with — one or more blocks have been modified.'}
              </p>
            </div>

            {/* Signature Valid Card */}
            <div
              className={`verify-check-card ${
                result.signatureValid ? 'pass' : 'fail'
              }`}
            >
              <div className="verify-check-icon-wrap">
                <HiOutlineLink />
              </div>
              <h3>Digital Signature</h3>
              <p className="verify-check-status">
                {result.signatureValid ? '✓ VERIFIED' : '✗ FORGED'}
              </p>
              <p className="verify-check-desc">
                {result.signatureValid
                  ? "The sender's RSA-SHA256 digital signature is authentic — the message was not forged."
                  : 'Signature verification failed — this message may have been forged or the sender identity is compromised.'}
              </p>
            </div>
          </div>

          {/* Detailed Info */}
          <div className="verify-details-card">
            <div className="card-header">
              <h2>
                <HiOutlineCube /> Verification Details
              </h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleCopyLink}
              >
                <HiOutlineClipboardDocument />
                {copied ? 'Copied!' : 'Share Verification Link'}
              </button>
            </div>

            <div className="verify-details-grid">
              <div className="block-field">
                <span className="field-label">Message ID</span>
                <span className="field-value">{result.messageId}</span>
              </div>
              <div className="block-field">
                <span className="field-label">Message Hash (SHA-256)</span>
                <span className="field-value">{result.messageHash}</span>
              </div>
              <div className="block-field">
                <span className="field-label">Blockchain Hash</span>
                <span className="field-value">
                  {result.blockchainMessageHash || '—'}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                }}
              >
                <div className="block-field">
                  <span className="field-label">Block Index</span>
                  <span className="field-value">#{result.blockIndex}</span>
                </div>
                <div className="block-field">
                  <span className="field-label">Mined At</span>
                  <span className="field-value">
                    {formatTime(result.minedAt)}
                  </span>
                </div>
                <div className="block-field">
                  <span className="field-label">Verified At</span>
                  <span className="field-value">
                    {formatTime(result.verifiedAt)}
                  </span>
                </div>
              </div>

              {/* Sender/Recipient — shown or redacted */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                }}
              >
                <div className="block-field">
                  <span className="field-label">Sender</span>
                  <span className="field-value">
                    {typeof result.sender === 'string'
                      ? result.sender
                      : result.sender?.username || '—'}
                  </span>
                </div>
                <div className="block-field">
                  <span className="field-label">Recipient</span>
                  <span className="field-value">
                    {typeof result.recipient === 'string'
                      ? result.recipient
                      : result.recipient?.username || '—'}
                  </span>
                </div>
              </div>

              <div className="block-field">
                <span className="field-label">Total Blocks in Chain</span>
                <span className="field-value">{result.totalBlocks}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No result yet — show explanation */}
      {!result && !loading && !error && !paramId && (
        <div className="empty-state" style={{ marginTop: '2rem' }}>
          <div className="empty-icon">🛡️</div>
          <h3>Blockchain-Verified Message Integrity</h3>
          <p>
            Paste any Message ID above to verify its integrity against the
            blockchain. No decryption needed — this proves the message was not
            tampered with.
          </p>
        </div>
      )}
    </div>
  );
};

export default TamperDashboard;
