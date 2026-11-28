import { tokenService } from '../services/token.service.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/apiError.js';

export const verifyJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication token is required');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new ApiError(401, 'Malformed authentication token');
    }

    // Verify token signature & expiry
    const decoded = tokenService.verifyAccessToken(token);

    // Fetch user from DB
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      throw new ApiError(401, 'User account associated with this token no longer exists');
    }

    if (user.accountStatus !== 'active') {
      throw new ApiError(403, `User account is currently ${user.accountStatus}`);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
