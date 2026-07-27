import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { blockchainService, messageService } from '../../services/api';
import {
  HiOutlineCube,
  HiOutlineShieldCheck,
  HiOutlineLink,
  HiOutlineClock,
  HiOutlineArrowDown,
  HiOutlineFingerPrint,
  HiOutlineKey,
} from 'react-icons/hi2';

const BlockchainExplorer = () => {
  const [chain, setChain] = useState([]);
  const [chainInfo, setChainInfo] = useState({});
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [blockMessageMap, setBlockMessageMap] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    fetchChain();
  }, []);

  const fetchChain = async () => {
    try {
      const [chainRes, validRes] = await Promise.all([
        blockchainService.getChain(),
        blockchainService.validate(),
      ]);
      setChain(chainRes.data.chain);
      setChainInfo({
        length: chainRes.data.length,
        difficulty: chainRes.data.difficulty,
      });
      setValidation(validRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Build a map of blockchainHash -> messageId from sent+inbox messages
  useEffect(() => {
    const buildMap = async () => {
      try {
        const [inboxRes, sentRes] = await Promise.all([
          messageService.getInbox(),
          messageService.getSent(),
        ]);
        const map = {};
        [...(inboxRes.data.messages || []), ...(sentRes.data.messages || [])].forEach((msg) => {
          if (msg.blockchainHash) {
            map[msg.blockchainHash] = msg.id;
          }
          // Also map by blockIndex as fallback
          if (msg.blockIndex !== undefined) {
            map[`block_${msg.blockIndex}`] = msg.id;
          }
        });
        setBlockMessageMap(map);
      } catch (err) {
        // Non-critical — verify buttons just won't appear for unmapped blocks
      }
    };
    buildMap();
  }, []);

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getBlockTypeInfo = (block) => {
    const type = block.blockType || 'MESSAGE';
    switch (type) {
      case 'KEY_REVOCATION':
        return { badge: '🔑', label: 'Key Revocation Event', color: '#ef4444', borderColor: '#ef4444' };
      case 'ANON_COMMITMENT':
        return { badge: '👤', label: 'Anonymous Identity', color: '#6b7280', borderColor: '#6b7280' };
      case 'ANON_MESSAGE':
        return { badge: '👤', label: 'Anonymous Message', color: '#8b5cf6', borderColor: '#8b5cf6' };
      case 'GROUP_MESSAGE':
        return { badge: '👥', label: 'Group Message', color: '#06b6d4', borderColor: '#06b6d4' };
      default:
        return { badge: null, label: null, color: null, borderColor: null };
    }
  };

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="page-header">
        <h1>⛓️ Blockchain Explorer</h1>
        <p>
          Inspect the immutable chain of message hashes — each block links to
          the previous via SHA-256
        </p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <HiOutlineCube />
          </div>
          <div className="stat-value">{chainInfo.length || 0}</div>
          <div className="stat-label">Total Blocks</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon cyan">
            <HiOutlineLink />
          </div>
          <div className="stat-value">{chainInfo.difficulty || 0}</div>
          <div className="stat-label">PoW Difficulty</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">
            <HiOutlineShieldCheck />
          </div>
          <div className="stat-value">
            {validation?.isValid ? '✓' : '✗'}
          </div>
          <div className="stat-label">Chain Valid</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber">
            <HiOutlineClock />
          </div>
          <div className="stat-value">
            {chain.length > 0
              ? formatTime(chain[chain.length - 1].timestamp)
              : '—'}
          </div>
          <div className="stat-label">Last Block</div>
        </div>
      </div>

      {/* Chain Validation Status */}
      {validation && (
        <div
          className={`chain-status ${validation.isValid ? 'valid' : 'invalid'}`}
        >
          <HiOutlineShieldCheck />
          {validation.isValid
            ? `Blockchain integrity verified — all ${validation.totalBlocks} blocks are valid`
            : `Chain broken at block #${validation.invalidBlockIndex}: ${validation.reason}`}
        </div>
      )}

      {/* Block Chain View */}
      <div className="blockchain-chain">
        {[...chain].reverse().map((block, idx) => {
          const typeInfo = getBlockTypeInfo(block);
          const isSpecialBlock = !!typeInfo.badge;

          return (
          <div key={block.hash}>
            <div
              className={`block-card ${block.index === 0 ? 'genesis' : ''}`}
              style={isSpecialBlock ? { borderLeft: `3px solid ${typeInfo.borderColor}` } : {}}
            >
              <div className="block-header">
                <div className="block-index">
                  <span className="index-badge">{block.index}</span>
                  <span>
                    {block.index === 0 ? 'Genesis Block' : `Block #${block.index}`}
                  </span>
                  {/* Block type badges */}
                  {typeInfo.badge && (
                    <span style={{
                      marginLeft: '8px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      background: `${typeInfo.color}20`,
                      color: typeInfo.color,
                      border: `1px solid ${typeInfo.color}40`,
                    }}>
                      {typeInfo.badge} {typeInfo.label}
                    </span>
                  )}
                </div>
                <span className="block-timestamp">
                  {formatTime(block.timestamp)}
                </span>
              </div>

              <div className="block-details">
                <div className="block-field">
                  <span className="field-label">Block Hash</span>
                  <span className="field-value">{block.hash}</span>
                </div>
                <div className="block-field">
                  <span className="field-label">Previous Hash</span>
                  <span className="field-value">{block.previousHash}</span>
                </div>
                <div className="block-field">
                  <span className="field-label">Message Hash</span>
                  <span className="field-value">{block.messageHash}</span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '8px',
                  }}
                >
                  <div className="block-field">
                    <span className="field-label">Sender</span>
                    <span className="field-value">
                      {block.senderID === 'GENESIS'
                        ? 'GENESIS'
                        : (block.blockType === 'ANON_MESSAGE' ? '[HIDDEN]' : block.senderID.substring(0, 12) + '...')}
                    </span>
                  </div>
                  <div className="block-field">
                    <span className="field-label">Receiver</span>
                    <span className="field-value">
                      {block.receiverID === 'GENESIS'
                        ? 'GENESIS'
                        : (block.receiverID === 'SYSTEM' ? 'SYSTEM' : block.receiverID.substring(0, 12) + '...')}
                    </span>
                  </div>
                  <div className="block-field">
                    <span className="field-label">Nonce</span>
                    <span className="field-value">{block.nonce}</span>
                  </div>
                </div>
                {block.blockType && block.blockType !== 'MESSAGE' && (
                  <div className="block-field">
                    <span className="field-label">Block Type</span>
                    <span className="field-value">{block.blockType}</span>
                  </div>
                )}
              </div>

              {/* Verify Button — only for non-genesis message blocks with known messageId */}
              {block.index !== 0 && (!block.blockType || block.blockType === 'MESSAGE') && blockMessageMap[block.hash] && (
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate(`/verify/${blockMessageMap[block.hash]}`)}
                  >
                    <HiOutlineFingerPrint /> Verify Message
                  </button>
                </div>
              )}
            </div>

            {/* Connector between blocks */}
            {idx < chain.length - 1 && (
              <div className="block-connector">
                <span className="connector-icon">
                  <HiOutlineArrowDown />
                </span>
              </div>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
};

export default BlockchainExplorer;
