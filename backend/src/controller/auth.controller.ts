
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import User from "../model/User";
import jwt from "jsonwebtoken";

export const registerUser = async (
  req: Request,
  res: Response
) => {
  try {
    const body = req.body;

    // Validate request body
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    // Reject unknown fields
    const allowedFields = ["name", "email", "password"];

    if (Object.keys(body).some(
      (key) => !allowedFields.includes(key)
    )) {
      return res.status(400).json({
        success: false,
        message: "Unrecognized fields",
      });
    }

    const { name, email, password } = body;

    // Validate data types
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields must be strings",
      });
    }

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    // Validate empty fields
    if (!trimmedName || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Validate name
    if (trimmedName.length < 4 || trimmedName.length > 49) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 4-49 characters",
      });
    }

    if (normalizedEmail.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Email address is too long",
      });
    }

    // Validate email
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    // Validate password
    if (password.length < 8 || password.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Password must contain 8-50 characters",
      });
    }

    if (!password.trim()) {
      return res.status(400).json({
        success: false,
        message: "Password cannot contain only whitespace",
      });
    }

    // Check duplicate email
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user (role defaults to user)
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
    });

    // Return public user details only
    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error: any) {

    // Handle duplicate email (including concurrent requests)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const loginUser = async (
  req: Request,
  res: Response
) => {
  const allowedFields = ["email", "password"];

const emailRegex =
  /^(?!\.)(?!.*\.\.)[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(?<!\.)@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

  try {
    const body = req.body;

    // 1. Validate request body
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    // 2. Reject unknown fields
    const hasUnknownFields = Object.keys(body).some(
      (key) => !allowedFields.includes(key)
    );

    if (hasUnknownFields) {
      return res.status(400).json({
        success: false,
        message: "Unrecognized fields",
      });
    }

    // 3. Validate data types
    const { email, password } = body;

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password must be strings",
      });
    }

    // 4. Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // 5. Validate empty fields
    if (!normalizedEmail || !password.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // 6. Validate email length
    if (normalizedEmail.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Email must not exceed 100 characters",
      });
    }

    // 7. Validate email format
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    const [localPart, domain] = normalizedEmail.split("@");
    const domainLabels = domain.split(".");

    if (
      localPart.length > 64 ||
      domainLabels.some(
        (label) => label.length > 63
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    // 8. Validate password length
    const passwordBytes = Buffer.byteLength(
      password,
      "utf8"
    );

    if (
      password.length < 8 ||
      password.length > 50 ||
      passwordBytes > 72 ||
      password.includes("\0")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid password length or format",
      });
    }

    // 9. Find user
    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    // 10. Validate credentials
    if (!user) {
      // Dummy comparison reduces the obvious timing difference.
      await bcrypt.compare(
        password,
        "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
      );

      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 11. Validate stored password hash
    let passwordMatches = false;

    try {
      passwordMatches = await bcrypt.compare(
        password,
        user.password
      );
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 12. Validate account status
    // Add these checks only if your User schema supports them.
    if (
      user.isActive === false ||
      user.isSuspended === true
    ) {
      return res.status(403).json({
        success: false,
        message: "Account is not active",
      });
    }

    // 13. Generate JWT
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: user.role,
      },
      jwtSecret,
      {
        expiresIn: "1d",
        algorithm: "HS256",
      }
    );

    // 14. Return successful response
    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error: unknown) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

