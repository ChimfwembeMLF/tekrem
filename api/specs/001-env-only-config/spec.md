# Feature Specification: Environment-Only Configuration

**Feature Branch**: `001-env-only-config`

**Created**: 2026-10-05

**Status**: Draft

**Input**: User description: "i want to migrate from from yaml to use .env fullly"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configure the app from a single source (Priority: P1)

A developer cloning the boilerplate sets every setting (server port, database, JWT, Redis, app version, third-party credentials) in `.env` files only. No YAML configuration files are read or required.

**Why this priority**: Today settings are split between YAML files and `.env`, which causes confusion about where a value comes from. A single source is the core of this request.

**Independent Test**: Delete the `config/` YAML files, provide a complete `.env`, start the app, and confirm it boots and uses the `.env` values.

**Acceptance Scenarios**:

1. **Given** a complete `.env` and no YAML config files, **When** the app starts, **Then** it starts successfully on the configured port with the configured database, JWT, and Redis settings.
2. **Given** a value that previously lived in YAML (port, DB type, JWT expiry, Redis host/port, app version), **When** the developer changes it in `.env`, **Then** the app uses the new value on next start.

---

### User Story 2 - Per-environment settings (Priority: P2)

A developer or operator uses different env files or real environment variables for development and production, with real environment variables taking precedence.

**Why this priority**: Replaces the role of `development.yml` and `production.yml`.

**Independent Test**: Run with the development and production env setups and confirm each applies its own values, and that an exported variable overrides the file value.

**Acceptance Scenarios**:

1. **Given** a development and a production env file, **When** the app runs in each mode, **Then** each mode uses its own values.
2. **Given** a variable set both in the env file and in the process environment, **When** the app starts, **Then** the process environment value wins.

---

### User Story 3 - Clear failure on missing settings (Priority: P3)

When a required setting is missing or invalid, startup fails immediately with a message naming the variable.

**Why this priority**: Without YAML defaults, missing values must be easy to diagnose.

**Independent Test**: Remove a required variable and confirm startup fails with a message naming it.

**Acceptance Scenarios**:

1. **Given** a required variable is missing, **When** the app starts, **Then** it fails before accepting requests and names the missing variable.
2. **Given** a variable has an invalid value (e.g. non-numeric port), **When** the app starts, **Then** it fails with a message naming the variable.

---

### Edge Cases

- A value previously defaulted by YAML (e.g. port 3000) is absent from `.env`: a documented default applies or startup fails clearly, never a silent undefined.
- Existing deployments that only have YAML files: the README documents the mapping from each YAML key to its environment variable.
- Boolean and numeric values arrive as strings and must be interpreted consistently.
- Secrets must not be committed; only the example env file is tracked.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST read all application settings exclusively from environment variables (loaded from `.env` files or the process environment).
- **FR-002**: The system MUST NOT require or read any YAML configuration file, and the YAML config files and their dependency MUST be removed.
- **FR-003**: Every setting currently defined in YAML (server port, database type and port, JWT expiry, Redis host and port, app version, environment name) MUST have an equivalent environment variable.
- **FR-004**: The example env file MUST list every supported variable with placeholder values and brief descriptions.
- **FR-005**: The system MUST validate required variables at startup and fail with a message naming any missing or invalid variable.
- **FR-006**: Process environment variables MUST take precedence over values in env files.
- **FR-007**: Development and production MUST each be configurable through their own env file or environment variables.
- **FR-008**: Existing behavior (port selection, database connection, authentication, API documentation) MUST be unchanged when equivalent values are supplied.
- **FR-009**: Documentation MUST describe how to configure the app and map old YAML keys to new variables.

### Key Entities

- **Application Setting**: A named configuration value (name, value type, required or optional, default if any).
- **Environment Profile**: A set of settings for a mode (development, production).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The app starts and passes existing automated tests with zero YAML configuration files present.
- **SC-002**: 100% of settings previously in YAML are configurable via environment variables.
- **SC-003**: A new developer can configure and run the app by copying the example env file and editing values, in under 5 minutes.
- **SC-004**: Startup with a missing required variable fails within 5 seconds and names the variable in 100% of tested cases.

## Assumptions

- Settings already read from environment variables (database credentials, JWT secret, OAuth credentials) keep their current variable names.
- Reasonable defaults (e.g. port 3000, Redis localhost:6379) are kept for non-sensitive settings.
- Secrets have no defaults and are required where the related feature is used.
- Out of scope: secret managers, remote configuration, and runtime config reloading.
