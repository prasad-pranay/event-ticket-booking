
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import User from "../model/User";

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
