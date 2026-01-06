const Seller = require('../models/Seller');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');

/**
 * Seller login controller
 * Authenticates seller with email and password
 * Returns JWT token on successful authentication
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find seller by email
    const seller = await Seller.findOne({ email });
    if (!seller) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if seller is active
    if (!seller.isActive) {
      return res.status(403).json({ message: 'Your account is inactive' });
    }

    // Check if seller is approved
    if (!seller.isApproved) {
      return res.status(403).json({ message: 'Your account is pending approval' });
    }

    // Compare passwords
    const isPasswordValid = await comparePassword(password, seller.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token with seller role
    const token = generateToken(seller._id, 'seller');

    res.json({
      success: true,
      message: 'Login successful',
      token,
      seller: {
        id: seller._id,
        email: seller.email,
        businessName: seller.businessName,
        ownerName: seller.ownerName,
        role: seller.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Seller registration controller
 * Creates new seller account (pending approval)
 */
const register = async (req, res, next) => {
  try {
    const { email, password, businessName, ownerName, phone, businessAddress, description } =
      req.body;

    // Validate input
    if (!email || !password || !businessName || !ownerName || !phone) {
      return res.status(400).json({
        message: 'Email, password, business name, owner name, and phone are required',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if seller already exists
    const existingSeller = await Seller.findOne({ email });
    if (existingSeller) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create new seller
    const seller = new Seller({
      email,
      password: hashedPassword,
      businessName,
      ownerName,
      phone,
      businessAddress,
      description,
      isApproved: false, // Requires admin approval
    });

    await seller.save();

    res.status(201).json({
      success: true,
      message: 'Seller registered successfully. Pending admin approval.',
      seller: {
        id: seller._id,
        email: seller.email,
        businessName: seller.businessName,
        ownerName: seller.ownerName,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current seller profile
 * Requires valid JWT token
 */
const getProfile = async (req, res, next) => {
  try {
    const seller = await Seller.findById(req.userId).select('-password');

    if (!seller) {
      return res.status(404).json({ message: 'Seller not found' });
    }

    res.json({
      success: true,
      seller,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update seller profile
 * Requires valid JWT token
 */
const updateProfile = async (req, res, next) => {
  try {
    const { businessName, ownerName, phone, businessAddress, description, logo } = req.body;

    const seller = await Seller.findById(req.userId);

    if (!seller) {
      return res.status(404).json({ message: 'Seller not found' });
    }

    // Update fields
    if (businessName) seller.businessName = businessName;
    if (ownerName) seller.ownerName = ownerName;
    if (phone) seller.phone = phone;
    if (businessAddress) seller.businessAddress = businessAddress;
    if (description) seller.description = description;
    if (logo) seller.logo = logo;

    await seller.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      seller: {
        id: seller._id,
        email: seller.email,
        businessName: seller.businessName,
        ownerName: seller.ownerName,
        phone: seller.phone,
        businessAddress: seller.businessAddress,
        description: seller.description,
        logo: seller.logo,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  register,
  getProfile,
  updateProfile,
};
