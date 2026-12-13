
import request from "supertest";
import app from "../src/index";

describe("Application", () => {
  describe("GET /health", () => {
    it("should return 200 when server is running", async () => {
      const response = await request(app).get("/health");

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        success: true,
        message: "Server is running",
      });
    });
  });

  describe("Invalid routes", () => {
    it("should return 404 for an unknown endpoint", async () => {
      const response = await request(app).get("/api/invalid");

      expect(response.status).toBe(404);
    });
  });
});
