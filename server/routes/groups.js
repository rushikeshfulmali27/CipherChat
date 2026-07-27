const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const groupAuth = require('../middleware/groupAuth');
const Group = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');
const User = require('../models/User');
const blockchain = require('../blockchain/Blockchain');
const { sha256 } = require('../crypto/hashing');
const { signData } = require('../crypto/signing');
const { decryptPrivateKey } = require('../crypto/keyManager');

/**
 * Helper: Encrypt an AES key with a user's RSA public key
 */
const encryptGroupKeyForUser = (groupKey, publicKey) => {
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    groupKey
  );
  return encrypted.toString('base64');
};

/**
 * Helper: Decrypt the group AES key using the user's RSA private key
 */
const decryptGroupKey = (encryptedGroupKey, privateKey) => {
  return crypto.privateDecrypt(
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    Buffer.from(encryptedGroupKey, 'base64')
  );
};

/**
 * POST /api/groups/create
 * Create a new group with founding members
 */
router.post('/create', authMiddleware, async (req, res) => {
  try {
    const { name, memberIds } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group name is required' });
    }

    // Generate random AES-256 group key
    const groupKey = crypto.randomBytes(32);

    // Build members array — creator is always admin
    const allMemberIds = [req.userId.toString(), ...(memberIds || [])];
    const uniqueMemberIds = [...new Set(allMemberIds)];

    // Fetch all member public keys
    const users = await User.find({ _id: { $in: uniqueMemberIds } }).select('publicKey');
    const userMap = {};
    users.forEach((u) => { userMap[u._id.toString()] = u; });

    const members = uniqueMemberIds.map((uid) => {
      const user = userMap[uid];
      if (!user) return null;
      return {
        userId: uid,
        role: uid === req.userId.toString() ? 'admin' : 'member',
        encryptedGroupKey: encryptGroupKeyForUser(groupKey, user.publicKey),
      };
    }).filter(Boolean);

    if (members.length < 1) {
      return res.status(400).json({ success: false, error: 'At least one valid member is required' });
    }

    const group = await Group.create({
      name: name.trim(),
      createdBy: req.userId,
      members,
    });

    res.status(201).json({
      success: true,
      group: {
        id: group._id,
        name: group.name,
        memberCount: group.members.length,
        createdAt: group.createdAt,
      },
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ success: false, error: 'Server error creating group' });
  }
});

/**
 * GET /api/groups/my-groups
 * Get all groups the authenticated user belongs to
 */
router.get('/my-groups', authMiddleware, async (req, res) => {
  try {
    const groups = await Group.find({
      'members.userId': req.userId,
      isActive: true,
    }).populate('createdBy', 'username');

    const result = groups.map((g) => {
      const myMember = g.members.find((m) => m.userId.toString() === req.userId.toString());
      return {
        id: g._id,
        name: g.name,
        memberCount: g.members.length,
        myRole: myMember?.role || 'viewer',
        createdBy: g.createdBy?.username || 'Unknown',
        createdAt: g.createdAt,
      };
    });

    res.json({ success: true, groups: result });
  } catch (error) {
    console.error('My groups error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * POST /api/groups/:id/add-member
 * Admin only — add a new member to the group
 */
router.post('/:id/add-member', authMiddleware, groupAuth, async (req, res) => {
  try {
    if (req.memberRole !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only admins can add members' });
    }

    const { userId, role, password } = req.body;
    if (!userId || !password) {
      return res.status(400).json({ success: false, error: 'userId and password are required' });
    }

    // Check if already a member
    const existing = req.group.members.find((m) => m.userId.toString() === userId);
    if (existing) {
      return res.status(400).json({ success: false, error: 'User is already a member' });
    }

    // Get new member's public key
    const newMember = await User.findById(userId).select('publicKey');
    if (!newMember) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Decrypt the admin's group key to re-encrypt for the new member
    const admin = await User.findById(req.userId);
    const adminPrivateKey = decryptPrivateKey(admin.encryptedPrivateKey, password);
    const groupKey = decryptGroupKey(req.memberRecord.encryptedGroupKey, adminPrivateKey);

    // Encrypt group key for new member
    const encryptedGroupKey = encryptGroupKeyForUser(groupKey, newMember.publicKey);

    req.group.members.push({
      userId,
      role: role || 'member',
      encryptedGroupKey,
    });
    await req.group.save();

    res.json({
      success: true,
      message: 'Member added successfully',
      memberCount: req.group.members.length,
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ success: false, error: 'Server error adding member' });
  }
});

/**
 * DELETE /api/groups/:id/remove-member
 * Admin only — remove a member from the group
 */
router.delete('/:id/remove-member', authMiddleware, groupAuth, async (req, res) => {
  try {
    if (req.memberRole !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only admins can remove members' });
    }

    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, error: 'userId is required' });
    }

    if (userId === req.userId.toString()) {
      return res.status(400).json({ success: false, error: 'Cannot remove yourself' });
    }

    req.group.members = req.group.members.filter(
      (m) => m.userId.toString() !== userId
    );
    await req.group.save();

    res.json({
      success: true,
      message: 'Member removed',
      memberCount: req.group.members.length,
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ success: false, error: 'Server error removing member' });
  }
});

/**
 * POST /api/groups/:id/send
 * Send a message to a group — member or admin only
 */
router.post('/:id/send', authMiddleware, groupAuth, async (req, res) => {
  try {
    if (req.memberRole === 'viewer') {
      return res.status(403).json({ success: false, error: 'Viewers cannot send messages' });
    }

    const { content, password } = req.body;
    if (!content || !password) {
      return res.status(400).json({ success: false, error: 'content and password are required' });
    }

    // Get sender's private key
    const sender = await User.findById(req.userId);
    let senderPrivateKey;
    try {
      senderPrivateKey = decryptPrivateKey(sender.encryptedPrivateKey, password);
    } catch {
      return res.status(400).json({ success: false, error: 'Invalid password' });
    }

    // Decrypt the group AES key
    const groupKey = decryptGroupKey(req.memberRecord.encryptedGroupKey, senderPrivateKey);

    // Hash the message
    const messageHash = sha256(content);

    // Sign the hash
    const signature = signData(messageHash, senderPrivateKey);

    // Encrypt message with group AES key
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', groupKey, iv);
    let encryptedContent = cipher.update(content, 'utf8', 'hex');
    encryptedContent += cipher.final('hex');

    // Mine a GROUP_MESSAGE block
    const block = await blockchain.addBlock(
      messageHash,
      req.userId.toString(),
      req.group._id.toString(),
      'GROUP_MESSAGE'
    );

    const groupMsg = await GroupMessage.create({
      groupId: req.group._id,
      senderId: req.userId,
      encryptedContent,
      iv: iv.toString('hex'),
      messageHash,
      signature,
      blockIndex: block.index,
      blockHash: block.hash,
    });

    res.status(201).json({
      success: true,
      message: {
        id: groupMsg._id,
        blockIndex: block.index,
        blockHash: block.hash,
        messageHash,
      },
    });
  } catch (error) {
    console.error('Group send error:', error);
    res.status(500).json({ success: false, error: 'Server error sending group message' });
  }
});

/**
 * GET /api/groups/:id/messages
 * Get all messages in a group — all roles can view
 */
router.get('/:id/messages', authMiddleware, groupAuth, async (req, res) => {
  try {
    const messages = await GroupMessage.find({ groupId: req.group._id })
      .populate('senderId', 'username')
      .sort({ sentAt: -1 });

    res.json({
      success: true,
      messages: messages.map((msg) => ({
        id: msg._id,
        sender: {
          id: msg.senderId._id,
          username: msg.senderId.username,
        },
        messageHash: msg.messageHash,
        blockIndex: msg.blockIndex,
        blockHash: msg.blockHash,
        sentAt: msg.sentAt,
        isDestroyed: msg.isDestroyed,
        // Client needs password to decrypt
        requiresDecryption: !msg.isDestroyed,
      })),
    });
  } catch (error) {
    console.error('Group messages error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * POST /api/groups/:id/decrypt/:msgId
 * Decrypt a group message using the group key
 */
router.post('/:id/decrypt/:msgId', authMiddleware, groupAuth, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, error: 'Password required' });
    }

    const msg = await GroupMessage.findById(req.params.msgId);
    if (!msg || msg.groupId.toString() !== req.group._id.toString()) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    if (msg.isDestroyed) {
      return res.status(410).json({ success: false, error: 'Message has been destroyed' });
    }

    // Decrypt user's private key
    const user = await User.findById(req.userId);
    let privateKey;
    try {
      privateKey = decryptPrivateKey(user.encryptedPrivateKey, password);
    } catch {
      return res.status(400).json({ success: false, error: 'Invalid password' });
    }

    // Decrypt the group key
    const groupKey = decryptGroupKey(req.memberRecord.encryptedGroupKey, privateKey);

    // Decrypt the message
    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      groupKey,
      Buffer.from(msg.iv, 'hex')
    );
    let decryptedContent = decipher.update(msg.encryptedContent, 'hex', 'utf8');
    decryptedContent += decipher.final('utf8');

    // Verify integrity
    const computedHash = sha256(decryptedContent);
    const integrityCheck = computedHash === msg.messageHash;

    res.json({
      success: true,
      message: {
        content: decryptedContent,
        sender: msg.senderId,
        sentAt: msg.sentAt,
      },
      verification: {
        integrityCheck,
        blockIndex: msg.blockIndex,
        blockHash: msg.blockHash,
      },
    });
  } catch (error) {
    console.error('Group decrypt error:', error);
    res.status(500).json({ success: false, error: 'Server error decrypting message' });
  }
});

/**
 * GET /api/groups/:id/members
 * Get all members of a group with their roles
 */
router.get('/:id/members', authMiddleware, groupAuth, async (req, res) => {
  try {
    const group = await Group.findById(req.group._id).populate('members.userId', 'username email');

    const members = group.members.map((m) => ({
      userId: m.userId._id,
      username: m.userId.username,
      email: m.userId.email,
      role: m.role,
    }));

    res.json({ success: true, members });
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
