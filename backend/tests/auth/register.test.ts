
import request from "supertest";
import app from "../../src/index";

describe("POST /api/auth/register", () => {
  const validUser = {
    name: "Pranay Prasad",
    email: "pranay@example.com",
    password: "Password123",
  };

  // ------------------------------------
  // 1. Successful registration
  // ------------------------------------

  describe("Successful registration", () => {
    it("should register a user with valid details", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(validUser);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });

    it("should assign the default user role", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(validUser);

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe("user");
    });

    it("should not return the user's password", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(validUser);

      expect(response.status).toBe(201);
      expect(response.body.user).not.toHaveProperty("password");
    });

    it("should accept a name containing exactly 4 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          name: "John",
        });

      expect(response.status).toBe(201);
    });

    it("should accept a name containing exactly 49 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          name: "A".repeat(49),
        });

      expect(response.status).toBe(201);
    });

    it("should accept a password containing exactly 8 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          password: "Pass1234",
        });

      expect(response.status).toBe(201);
    });

    it("should accept a password containing exactly 50 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          password: "P".repeat(50),
        });

      expect(response.status).toBe(201);
    });
  });

  // ------------------------------------
  // 2. Missing required fields
  // ------------------------------------

  describe("Missing required fields", () => {
    it("should reject registration when name is missing", async () => {
      const { name, ...user } = validUser;

      const response = await request(app)
        .post("/api/auth/register")
        .send(user);

      expect(response.status).toBe(400);
    });

    it("should reject registration when email is missing", async () => {
      const { email, ...user } = validUser;

      const response = await request(app)
        .post("/api/auth/register")
        .send(user);

      expect(response.status).toBe(400);
    });

    it("should reject registration when password is missing", async () => {
      const { password, ...user } = validUser;

      const response = await request(app)
        .post("/api/auth/register")
        .send(user);

      expect(response.status).toBe(400);
    });

    it("should reject registration when all fields are missing", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({});

      expect(response.status).toBe(400);
    });

    it("should reject registration when no request body is sent", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .set("Content-Type", "application/json")
        .send();

      expect(response.status).toBe(400);
    });
  });

  // ------------------------------------
  // 3. Empty field validation
  // ------------------------------------

  describe("Empty field validation", () => {
    it.each([
      ["empty name", { name: "" }],
      ["empty email", { email: "" }],
      ["empty password", { password: "" }],
      ["whitespace-only name", { name: "   " }],
      ["whitespace-only email", { email: "   " }],
    ])("should reject registration with %s", async (_, field) => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          ...field,
        });

      expect(response.status).toBe(400);
    });
  });

  // ------------------------------------
  // 4. Data type validation
  // ------------------------------------

  describe("Data type validation", () => {
    it.each([
      ["name as number", { name: 123 }],
      ["name as boolean", { name: true }],
      ["name as array", { name: ["John"] }],
      ["name as object", { name: { first: "John" } }],

      ["email as number", { email: 123 }],
      ["email as boolean", { email: true }],
      ["email as array", { email: ["john@example.com"] }],
      ["email as object", { email: { value: "john@example.com" } }],

      ["password as number", { password: 12345678 }],
      ["password as boolean", { password: true }],
      ["password as array", { password: ["Password123"] }],
      ["password as object", { password: { value: "Password123" } }],
    ])("should reject %s", async (_, field) => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          ...field,
        });

      expect(response.status).toBe(400);
    });
  });

  // ------------------------------------
  // 5. Name validation
  // ------------------------------------

  describe("Name validation", () => {
    it("should reject names containing fewer than 4 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          name: "Joe",
        });

      expect(response.status).toBe(400);
    });

    it("should reject names containing more than 49 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          name: "A".repeat(50),
        });

      expect(response.status).toBe(400);
    });

    it("should reject names containing only whitespace", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          name: "     ",
        });

      expect(response.status).toBe(400);
    });
  });

  // ------------------------------------
  // 6. Email validation
  // ------------------------------------

  describe("Email validation", () => {
    it.each([
      "invalidemail.com",
      "invalid@",
      "@example.com",
      "johnexample.com",
      "john@@example.com",
      "john@.com",
      "john@example",
      "john example@example.com",
      "john@example..com",
    ])("should reject invalid email: %s", async (email) => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          email,
        });

      expect(response.status).toBe(400);
    });

    it("should reject emails without an @ symbol", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          email: "johnexample.com",
        });

      expect(response.status).toBe(400);
    });

    it("should normalize email addresses to lowercase", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          email: "JOHN@EXAMPLE.COM",
        });

      expect(response.status).toBe(201);
      expect(response.body.user.email).toBe("john@example.com");
    });
  });

  // ------------------------------------
  // 7. Password validation
  // ------------------------------------

  describe("Password validation", () => {
    it("should reject passwords containing fewer than 8 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          password: "Pass123",
        });

      expect(response.status).toBe(400);
    });

    it("should reject passwords containing more than 50 characters", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          password: "P".repeat(51),
        });

      expect(response.status).toBe(400);
    });
  });

  // ------------------------------------
  // 8. Duplicate email validation
  // ------------------------------------

  describe("Duplicate email validation", () => {
    it("should reject registration when email already exists", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(validUser);

      const response = await request(app)
        .post("/api/auth/register")
        .send(validUser);

      expect(response.status).toBe(409);
    });

    it("should reject duplicate emails regardless of letter casing", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(validUser);

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          email: "PRANAY@EXAMPLE.COM",
        });

      expect(response.status).toBe(409);
    });
  });

  // ------------------------------------
  // 9. Unknown fields validation
  // ------------------------------------

  describe("Unknown fields validation", () => {
    it("should reject registration containing only unrecognized keys", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          username: "Pranay",
          mail: "pranay@example.com",
          pass: "Password123",
        });

      expect(response.status).toBe(400);
    });

    it("should reject additional unrecognized fields", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          age: 21,
        });

      expect(response.status).toBe(400);
    });

    it("should reject attempts to assign admin role during registration", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          role: "admin",
        });

      expect(response.status).toBe(400);
    });

    it("should reject a non-object request body", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(["Pranay", "pranay@example.com", "Password123"]);

      expect(response.status).toBe(400);
    });

    it("should reject an email exceeding 254 characters", async () => {
    const longEmail = `${"a".repeat(245)}@example.com`;

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        email: longEmail,
      });

    expect(response.status).toBe(400);
  });

  it("should reject a password containing only spaces", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        password: "        ",
      });

    expect(response.status).toBe(400);
  });

  it("should reject an email containing internal whitespace", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        email: "pranay @example.com",
      });

    expect(response.status).toBe(400);
  });

  it("should reject an email containing newline characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        email: "pranay\n@example.com",
      });

    expect(response.status).toBe(400);
  });

  it("should accept a password containing internal spaces", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        password: "my password 123",
      });

    expect(response.status).toBe(201);
  });

  it("should accept a password with exactly 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        password: "12345678",
      });

    expect(response.status).toBe(201);
  });

  it("should accept a password with exactly 50 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        password: "a".repeat(50),
      });

    expect(response.status).toBe(201);
  });

  it("should reject a password with 51 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        password: "a".repeat(51),
      });

    expect(response.status).toBe(400);
  });

  it("should reject a name exceeding 49 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        name: "a".repeat(50),
      });

    expect(response.status).toBe(400);
  });

  it("should accept uppercase email and normalize it", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        email: "PRANAY@EXAMPLE.COM",
      });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe("pranay@example.com");
  });

  it("should reject registration when an unknown role field is supplied", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        role: "admin",
      });

    expect(response.status).toBe(400);
  });
  });
});
