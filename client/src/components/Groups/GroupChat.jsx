import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { groupService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AddMemberModal from './AddMemberModal';
import {
  HiOutlineUserGroup, HiOutlineLockClosed, HiOutlinePaperAirplane,
  HiOutlineShieldCheck, HiOutlineUserPlus, HiOutlineUserMinus, HiOutlineCube
} from 'react-icons/hi2';

const GroupChat = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [decryptedMessages, setDecryptedMessages] = useState({});
  const [myRole, setMyRole] = useState('viewer');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [newMessage, setNewMessage] = useState('');
  const [sendPassword, setSendPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  
  const [decryptPassword, setDecryptPassword] = useState('');
  const [decryptingId, setDecryptingId] = useState(null);
  const [decryptError, setDecryptError] = useState('');
  
  const [showAddMember, setShowAddMember] = useState(false);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchGroupData();
  }, [id]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, decryptedMessages]);

  const fetchGroupData = async () => {
    try {
      // Get all user's groups to find the current one and its metadata
      const groupsRes = await groupService.getMyGroups();
      const currentGroup = groupsRes.data.groups.find(g => g.id === id);
      
      if (!currentGroup) {
        navigate('/groups');
        return;
      }
      
      setGroup(currentGroup);
      setMyRole(currentGroup.myRole);
      
      // Fetch members and messages
      const [membersRes, messagesRes] = await Promise.all([
        groupService.getMembers(id),
        groupService.getGroupMessages(id)
      ]);
      
      setMembers(membersRes.data.members);
      // Reverse messages to show oldest at top, newest at bottom
      setMessages(messagesRes.data.messages.reverse());
    } catch (err) {
      setError('Failed to load group data');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !sendPassword) return;
    
    setSendError('');
    setSending(true);
    try {
      await groupService.sendGroupMessage(id, { content: newMessage, password: sendPassword });
      setNewMessage('');
      // Optionally don't clear password so they can send multiple messages quickly
      // setSendPassword(''); 
      await fetchGroupData();
    } catch (err) {
      setSendError(err.response?.data?.error || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleDecrypt = async (msgId) => {
    if (!decryptPassword) return setDecryptError('Password is required');
    
    setDecryptError('');
    try {
      const res = await groupService.decryptMessage(id, msgId, decryptPassword);
      setDecryptedMessages(prev => ({
        ...prev,
        [msgId]: res.data
      }));
      setDecryptingId(null);
      // Store password temporarily for decrypting other messages in this session
      if (!sendPassword) setSendPassword(decryptPassword);
    } catch (err) {
      setDecryptError(err.response?.data?.error || 'Decryption failed');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    try {
      await groupService.removeMember(id, userId);
      fetchGroupData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin': return <span className="meta-tag pass" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>Admin</span>;
      case 'member': return <span className="meta-tag chain" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>Member</span>;
      case 'viewer': return <span className="meta-tag encrypted" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>Viewer</span>;
      default: return null;
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="main-content"><div className="alert alert-error">⚠️ {error}</div></div>;

  return (
    <div className="main-content" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)', padding: '0 1rem 1rem 1rem' }}>
      <div className="page-header" style={{ marginBottom: '1rem' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
          <HiOutlineUserGroup /> {group.name}
        </h1>
        <p style={{ margin: '4px 0 0 0' }}>End-to-End Encrypted Group Chat • Your Role: <strong style={{ textTransform: 'capitalize' }}>{myRole}</strong></p>
      </div>

      <div style={{ display: 'flex', flex: 1, gap: '1rem', minHeight: 0 }}>
        {/* Left Panel: Members */}
        <div style={{
          width: '280px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', overflow: 'hidden'
        }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Members ({members.length})</h3>
            {myRole === 'admin' && (
              <button className="btn btn-secondary btn-sm" onClick={() => setShowAddMember(true)} title="Add Member">
                <HiOutlineUserPlus />
              </button>
            )}
          </div>
          <div style={{ overflowY: 'auto', flex: 1, padding: '0.5rem' }}>
            {members.map(m => (
              <div key={m.userId} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 8px', borderBottom: '1px solid var(--border-subtle)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="sender-avatar" style={{ width: '32px', height: '32px', fontSize: '0.9rem' }}>
                    {m.username.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                      {m.username} {m.userId === user.id && '(You)'}
                    </span>
                    {getRoleBadge(m.role)}
                  </div>
                </div>
                {myRole === 'admin' && m.userId !== user.id && (
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px', color: 'var(--accent-warning)', borderColor: 'transparent', background: 'transparent' }}
                    onClick={() => handleRemoveMember(m.userId)}
                    title="Remove Member"
                  >
                    <HiOutlineUserMinus />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Chat & Messages */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)',
          borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', overflow: 'hidden'
        }}>
          {/* Messages Area */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: 'var(--bg-input)' }}>
            {messages.length === 0 ? (
              <div className="empty-state" style={{ background: 'transparent', border: 'none' }}>
                <div className="empty-icon">💬</div>
                <h3>No messages yet</h3>
                <p>Start the conversation securely.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {messages.map(msg => {
                  const isMe = msg.sender.id === user.id;
                  const decrypted = decryptedMessages[msg.id];
                  
                  return (
                    <div key={msg.id} style={{
                      alignSelf: isMe ? 'flex-end' : 'flex-start',
                      maxWidth: '75%',
                    }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px',
                        justifyContent: isMe ? 'flex-end' : 'flex-start',
                        fontSize: '0.8rem', color: 'var(--text-secondary)'
                      }}>
                        <span style={{ fontWeight: 600 }}>{isMe ? 'You' : msg.sender.username}</span>
                        <span>•</span>
                        <span>{new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      
                      <div style={{
                        background: isMe ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                        color: isMe ? '#fff' : 'var(--text-primary)',
                        padding: '12px 16px',
                        borderRadius: '16px',
                        borderBottomRightRadius: isMe ? '4px' : '16px',
                        borderBottomLeftRadius: isMe ? '16px' : '4px',
                        border: isMe ? 'none' : '1px solid var(--border-subtle)',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                      }}>
                        {decrypted ? (
                          <>
                            <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{decrypted.message.content}</div>
                            <div style={{
                              marginTop: '8px', paddingTop: '8px', borderTop: `1px solid ${isMe ? 'rgba(255,255,255,0.2)' : 'var(--border-subtle)'}`,
                              display: 'flex', gap: '8px', fontSize: '0.7rem', color: isMe ? 'rgba(255,255,255,0.8)' : 'var(--text-muted)'
                            }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }} title="Integrity Verified">
                                <HiOutlineShieldCheck /> Verified
                              </span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }} title={`Blockchain Hash: ${decrypted.verification.blockHash}`}>
                                <HiOutlineCube /> Block #{decrypted.verification.blockIndex}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: isMe ? 'rgba(255,255,255,0.8)' : 'var(--text-muted)', fontStyle: 'italic' }}>
                              <HiOutlineLockClosed /> Encrypted Message
                            </div>
                            
                            {decryptingId === msg.id ? (
                              <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                                {decryptError && <span style={{ color: isMe ? '#ffd700' : 'var(--accent-warning)', fontSize: '0.8rem' }}>{decryptError}</span>}
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  <input
                                    type="password"
                                    className="form-input"
                                    placeholder="Password"
                                    value={decryptPassword}
                                    onChange={(e) => setDecryptPassword(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleDecrypt(msg.id)}
                                    style={{ padding: '4px 8px', fontSize: '0.85rem', width: '120px' }}
                                    autoFocus
                                  />
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    style={{ background: isMe ? 'rgba(255,255,255,0.2)' : '', color: isMe ? '#fff' : '', border: 'none' }}
                                    onClick={() => handleDecrypt(msg.id)}
                                  >
                                    Decrypt
                                  </button>
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    style={{ padding: '4px', background: 'transparent', color: isMe ? '#fff' : '', border: 'none' }}
                                    onClick={() => setDecryptingId(null)}
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                className="btn btn-secondary btn-sm"
                                style={{ background: isMe ? 'rgba(255,255,255,0.2)' : 'var(--bg-primary)', color: isMe ? '#fff' : 'var(--text-primary)', border: isMe ? 'none' : '1px solid var(--border-subtle)', alignSelf: 'flex-start' }}
                                onClick={() => { setDecryptingId(msg.id); setDecryptError(''); }}
                              >
                                Decrypt & Verify
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          {myRole !== 'viewer' ? (
            <div style={{ padding: '1rem', borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-primary)' }}>
              {sendError && <div className="alert alert-error" style={{ marginBottom: '8px', padding: '8px' }}>⚠️ {sendError}</div>}
              <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Type an encrypted message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={{ flex: 1 }}
                    required
                  />
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Password (to sign)"
                    value={sendPassword}
                    onChange={(e) => setSendPassword(e.target.value)}
                    style={{ width: '180px' }}
                    required
                  />
                  <button type="submit" className="btn btn-primary" disabled={sending} style={{ minWidth: '100px' }}>
                    {sending ? <div className="spinner" style={{ width: '16px', height: '16px', borderTopColor: '#fff' }}></div> : <><HiOutlinePaperAirplane /> Send</>}
                  </button>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <HiOutlineLockClosed /> Messages are AES encrypted with the group key, signed with your private RSA key, and hashed to the blockchain.
                </div>
              </form>
            </div>
          ) : (
            <div style={{ padding: '1rem', borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)', textAlign: 'center', color: 'var(--text-muted)' }}>
              <HiOutlineShieldCheck style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              You are a viewer in this group and cannot send messages.
            </div>
          )}
        </div>
      </div>

      {showAddMember && (
        <AddMemberModal
          groupId={id}
          currentMembers={members}
          onClose={() => setShowAddMember(false)}
          onSuccess={() => { setShowAddMember(false); fetchGroupData(); }}
        />
      )}
    </div>
  );
};

export default GroupChat;
