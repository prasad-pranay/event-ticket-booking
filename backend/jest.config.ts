
import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",

  testMatch: [
    "**/tests/**/*.test.ts",
  ],
    
  setupFiles: ["<rootDir>/jest.setup.ts"],

  setupFilesAfterEnv: [
    "<rootDir>/tests/setup.ts",
  ],

  clearMocks: true,
  restoreMocks: true,

  testTimeout: 15000,

  coverageDirectory: "coverage",

  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts",
    "!src/**/*.d.ts",
  ],

  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/dist/",
  ],
};

export default config;
