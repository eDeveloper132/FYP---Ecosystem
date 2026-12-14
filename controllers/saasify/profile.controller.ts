import type { Response } from 'express';
import { SaasifyUser } from '../../models/saasify/User.js';
import { asyncHandler } from '../../helpers/api-error.helper.js';
import { clearSaasifyAuthCookie } from '../../helpers/saasify-jwt.helper.js';
import { isValidEmail } from '../../helpers/saasify-validation.helper.js';
import type { SaasifyAuthRequest } from '../../types/saasify.types.js';

export const getProfile = asyncHandler(async (req: SaasifyAuthRequest, res: Response) => {
  const userId = req.saasifyUser?.sub;
  const user = await SaasifyUser.findById(userId).select('-password');
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  res.status(200).json({ user });
});

export const updateProfile = asyncHandler(async (req: SaasifyAuthRequest, res: Response) => {
  const userId = req.saasifyUser?.sub;
  if (!userId) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
  const { name, email } = req.body as { name?: string; email?: string };

  if (!name?.trim() || !isValidEmail(email)) {
    res.status(400).json({ message: 'Name and valid email are required' });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await SaasifyUser.findOne({
    email: normalizedEmail,
    _id: { $ne: userId }
  });

  if (existingUser) {
    res.status(400).json({ message: 'Email is already in use' });
    return;
  }

  const user = await SaasifyUser.findByIdAndUpdate(
    userId,
    {
      name: name.trim(),
      email: normalizedEmail
    },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.status(200).json({
    message: 'Profile updated successfully',
    user
  });
});

export const changePassword = asyncHandler(async (req: SaasifyAuthRequest, res: Response) => {
  const userId = req.saasifyUser?.sub;
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!currentPassword || !newPassword) {
    res.status(400).json({ message: 'Current password and new password are required' });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ message: 'New password must be at least 6 characters long' });
    return;
  }

  const user = await SaasifyUser.findById(userId);
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  const isCurrentPasswordValid = await user.comparePassword(currentPassword);
  if (!isCurrentPasswordValid) {
    res.status(400).json({ message: 'Current password is incorrect' });
    return;
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({ message: 'Password changed successfully' });
});

export const deleteAccount = asyncHandler(async (req: SaasifyAuthRequest, res: Response) => {
  const userId = req.saasifyUser?.sub;
  const { password } = req.body as { password?: string };

  if (!password) {
    res.status(400).json({ message: 'Password is required to delete account' });
    return;
  }

  const user = await SaasifyUser.findById(userId);
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    res.status(400).json({ message: 'Password is incorrect' });
    return;
  }

  await SaasifyUser.findByIdAndDelete(userId);
  clearSaasifyAuthCookie(res);

  res.status(200).json({ message: 'Account deleted successfully' });
});
