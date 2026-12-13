
import request from "supertest";
import bcrypt from "bcrypt";
import User from "../../src/model/User";
import app from "../../src/index";

describe("POST /api/auth/login", () => {
  const validUser = {
    name: "Pranay Prasad",
    email: "pranay@example.com",
    password: "Password123",
  };

  // Create a valid user before every test
  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash(
      validUser.password,
      10
    );

    await User.create({
      name: validUser.name,
      email: validUser.email,
      password: hashedPassword,
      role: "user",
    });
  });

  // ----------------------------------------
  // 1. Successful login
  // ----------------------------------------

  describe("Successful login", () => {
    it("should log in with valid email and password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it("should return a JWT token after successful login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.token).toBeDefined();
      expect(typeof response.body.token).toBe("string");
      expect(response.body.token.length).toBeGreaterThan(0);
    });

    it("should return the logged-in user's details", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(response.status).toBe(200);

      expect(response.body.user).toMatchObject({
        name: validUser.name,
        email: validUser.email,
        role: "user",
      });
    });

    it("should not return the user's password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.user).not.toHaveProperty("password");
    });

    it("should accept an email containing uppercase characters", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "PRANAY@EXAMPLE.COM",
          password: validUser.password,
        });

      expect(response.status).toBe(200);
    });

    it("should accept an email containing leading and trailing whitespace", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "  pranay@example.com  ",
          password: validUser.password,
        });

      expect(response.status).toBe(200);
    });

    it.each([
      "pranay test@example.com",
      "pranay@example..com",
      "pranay@-example.com",
      "pranay@example-.com",
      "pranay@example.com..",
      "pranay@example.123",
      "a".repeat(65) + "@example.com",
      "pranay@" + "a".repeat(64) + ".com",
    ])("should reject invalid email: %s", async (email) => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email,
          password: validUser.password,
        });


      expect(response.status).toBe(400);
    });

    it("should reject an email containing a null byte", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "pranay\0@example.com",
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should reject email containing internal tabs", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "pranay\t@example.com",
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it.each([
    "\n".repeat(8),
    "\t".repeat(8),
    "P".repeat(51),
  ])("should reject invalid password: %s", async (password) => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: validUser.email,
        password,
      });


expect(response.status).toBe(400);
});

it("should reject passwords exceeding 72 UTF-8 bytes", async () => {
const response = await request(app)
.post("/api/auth/login")
.send({
email: validUser.email,
password: "😀".repeat(19),
});

expect(response.status).toBe(400);
});

it("should reject passwords containing null bytes", async () => {
const response = await request(app)
.post("/api/auth/login")
.send({
email: validUser.email,
password: "Password\0",
});

expect(response.status).toBe(400);
});

it("should preserve leading and trailing password spaces", async () => {
const response = await request(app)
.post("/api/auth/login")
.send({
email: validUser.email,
password: " Password123 ",
});

expect(response.status).toBe(401);
});

it("should accept a valid password with Unicode characters", async () => {
const password = "Pass😀123";

const hashedPassword = await bcrypt.hash(password, 10);

await User.findOneAndUpdate(
{ email: validUser.email },
{ password: hashedPassword }
);

const response = await request(app)
.post("/api/auth/login")
.send({
email: validUser.email,
password,
});

expect(response.status).toBe(200);
});

it.each([
    ["null email", { email: null, password: validUser.password }],
    ["null password", { email: validUser.email, password: null }],
    ["undefined email", { email: undefined, password: validUser.password }],
    ["undefined password", { email: validUser.email, password: undefined }],
  ])("should reject %s", async (_, body) => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(body);


expect(response.status).toBe(400);
});

  });

  // ----------------------------------------
  // 2. Missing required fields
  // ----------------------------------------

  describe("Missing required fields", () => {
    it("should reject login when email is missing", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should reject login when password is missing", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
        });

      expect(response.status).toBe(400);
    });

    it("should reject login when both email and password are missing", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({});

      expect(response.status).toBe(400);
    });

    it("should reject login when no request body is sent", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .set("Content-Type", "application/json")
        .send();

      expect(response.status).toBe(400);
    });

    it("should reject login when email is empty", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "",
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should reject login when password is empty", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "",
        });

      expect(response.status).toBe(400);
    });

    it("should reject login when both fields are empty", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "",
          password: "",
        });

      expect(response.status).toBe(400);
    });

    it("should reject whitespace-only email", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "   ",
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should reject whitespace-only password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "        ",
        });

      expect(response.status).toBe(400);
    });
  });

  // ----------------------------------------
  // 3. Data type validation
  // ----------------------------------------

  describe("Data type validation", () => {
    it.each([
      ["email as number", { email: 123 }],
      ["email as boolean", { email: true }],
      ["email as array", { email: ["pranay@example.com"] }],
      ["email as object", { email: { value: "pranay@example.com" } }],

      ["password as number", { password: 12345678 }],
      ["password as boolean", { password: true }],
      ["password as array", { password: ["Password123"] }],
      ["password as object", { password: { value: "Password123" } }],
    ])("should reject %s", async (_, field) => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
          ...field,
        });

      expect(response.status).toBe(400);
    });

    it("should reject a null request body", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send("");

      expect(response.status).toBe(400);
    });

    it("should reject an array as request body", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send([
          validUser.email,
          validUser.password,
        ]);

      expect(response.status).toBe(400);
    });
  });

  // ----------------------------------------
  // 4. Email format validation
  // ----------------------------------------

  describe("Email format validation", () => {
    it.each([
      "invalidemail.com",
      "pranayexample.com",
      "pranay@",
      "@example.com",
      "pranay@@example.com",
      "pranay@example",
      "pranay@.com",
      "pranay example@example.com",
      "pranay@example..com",
      "pranay@com",
      ".pranay@example.com",
      "pranay.@example.com",
    ])("should reject invalid email format: %s", async (email) => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email,
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should reject email without an @ symbol", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "pranayexample.com",
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should accept a valid Gmail address format", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(response.status).toBe(200);
    });
  });

  // ----------------------------------------
  // 5. Email length validation
  // ----------------------------------------

  describe("Email length validation", () => {
    it("should reject an email exceeding 100 characters", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "a".repeat(90) + "@example.com",
          password: validUser.password,
        });

      expect(response.status).toBe(400);
    });

    it("should accept an email containing exactly 100 characters when valid", async () => {
      const localPart = "a".repeat(64);
      const domain = "b".repeat(31);
      const email = `${localPart}@${domain}.com`;

      expect(email.length).toBe(100);

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email,
          password: validUser.password,
        });

      expect(response.status).toBe(401);
    });
  });

  // ----------------------------------------
  // 6. Password length validation
  // ----------------------------------------

  describe("Password length validation", () => {
    it("should reject passwords containing fewer than 8 characters", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "Pass123",
        });

      expect(response.status).toBe(400);
    });

    it("should reject passwords containing more than 50 characters", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "P".repeat(51),
        });

      expect(response.status).toBe(400);
    });

    it("should accept a password containing exactly 8 characters", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "Password",
        });

      expect(response.status).toBe(401);
    });

    it("should accept a password containing exactly 50 characters", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "P".repeat(50),
        });

      expect(response.status).toBe(401);
    });
  });

  // ----------------------------------------
  // 7. Invalid credentials
  // ----------------------------------------

  describe("Invalid credentials", () => {
    it("should reject an email that does not exist", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: validUser.password,
        });

      expect(response.status).toBe(401);
    });

    it("should reject an incorrect password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "WrongPassword123",
        });

      expect(response.status).toBe(401);
    });

    it("should reject incorrect email and password together", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: "WrongPassword123",
        });

      expect(response.status).toBe(401);
    });

    it("should return the same error message for unknown email and wrong password", async () => {
      const wrongEmailResponse = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: validUser.password,
        });

      const wrongPasswordResponse = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "WrongPassword123",
        });

      expect(wrongEmailResponse.status).toBe(401);
      expect(wrongPasswordResponse.status).toBe(401);

      expect(wrongEmailResponse.body.message).toBe(
        wrongPasswordResponse.body.message
      );
    });

    it("should reject a password with incorrect casing", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "password123",
        });

      expect(response.status).toBe(401);
    });
  });

  // ----------------------------------------
  // 8. Unknown fields validation
  // ----------------------------------------

  describe("Unknown fields validation", () => {
    it("should reject requests containing only unrecognized fields", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          username: "Pranay",
          pass: "Password123",
        });

      expect(response.status).toBe(400);
    });

    it("should reject requests containing additional unrecognized fields", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
          age: 21,
        });

      expect(response.status).toBe(400);
    });

    it("should reject role assignment through login request", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
          role: "admin",
        });

      expect(response.status).toBe(400);
    });
  });

  // ----------------------------------------
  // 9. Authentication token validation
  // ----------------------------------------

  describe("JWT token validation", () => {
    it("should return a non-empty token after successful login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: validUser.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.token.length).toBeGreaterThan(0);
    });

    it("should not return a token after failed login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: validUser.email,
          password: "WrongPassword123",
        });

      expect(response.status).toBe(401);
      expect(response.body.token).toBeUndefined();
    });
  });
});
