const Group = require('../models/Group');

/**
 * Group Authorization Middleware
 * Checks that the authenticated user is a member of the specified group.
 * Attaches req.memberRole ('admin', 'member', or 'viewer') and req.group.
 *
 * Usage: router.post('/:id/send', authMiddleware, groupAuth, ...)
 * Expects req.params.id to be the group ID.
 */
const groupAuth = async (req, res, next) => {
  try {
    const groupId = req.params.id;
    if (!groupId) {
      return res.status(400).json({ success: false, error: 'Group ID is required' });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, error: 'Group not found' });
    }

    if (!group.isActive) {
      return res.status(403).json({ success: false, error: 'This group has been deactivated' });
    }

    // Find the user in the members array
    const member = group.members.find(
      (m) => m.userId.toString() === req.userId.toString()
    );

    if (!member) {
      return res.status(403).json({ success: false, error: 'You are not a member of this group' });
    }

    req.group = group;
    req.memberRole = member.role;
    req.memberRecord = member;
    next();
  } catch (error) {
    console.error('Group auth error:', error);
    res.status(500).json({ success: false, error: 'Server error during group authorization' });
  }
};

module.exports = groupAuth;
