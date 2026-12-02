# Canvasly

Canvasly is a collaborative drawing board built with Ruby on Rails. Users can create boards, join existing boards with a nickname, and work together on a shared canvas.

## Requirements

- Ruby (check the project's required version with `ruby -v`)
- Rails (check with `bin/rails -v`)
- PostgreSQL
- Bundler

## Installation

Clone the repository:

```bash
git clone https://github.com/marykhodaparast/collaborative-board.git
cd collaborative-board
```

Install Ruby dependencies:

```bash
bundle install
```

## Database Configuration

Canvasly uses PostgreSQL.

### 1. Start PostgreSQL

Make sure the PostgreSQL service is running.

On macOS with Homebrew:

```bash
brew services start postgresql
```

### 2. Configure the database user

The application expects a PostgreSQL user named `inventra`.

If this user does not already exist, create it from a PostgreSQL administrator account:

```sql
CREATE ROLE inventra WITH LOGIN CREATEDB;
```

Set a password for this user:

```sql
ALTER ROLE inventra WITH PASSWORD 'YOUR_PASSWORD';
```

Replace `YOUR_PASSWORD` with your own secure password. Never commit database passwords to Git.

### 3. Set the database password

Before starting Rails, set the password in your terminal:

```bash
read -s INVENTRA_DB_PASSWORD
export INVENTRA_DB_PASSWORD
```

Enter your PostgreSQL password and press Enter. The password will not appear while typing.

### 4. Configure the database URL

For the development environment:

```bash
export DATABASE_URL="postgresql://inventra:${INVENTRA_DB_PASSWORD}@localhost:5432/collaborative_board_development"
```

**Important:** Environment variables are available only in the terminal session where they were exported. If you open a new terminal or restart your computer, configure them again before running Rails.

If Rails reports:

```text
fe_sendauth: no password supplied
```

it usually means the database password was not passed to PostgreSQL. Repeat steps 3 and 4.

### 5. Prepare the database

```bash
bin/rails db:prepare
```

To run pending migrations separately:

```bash
bin/rails db:migrate
```

### 6. Verify the database connection

```bash
bin/rails runner 'puts ActiveRecord::Base.connection.adapter_name'
```

Expected output:

```text
PostgreSQL
```

## Running the Application

Start the Rails server:

```bash
bin/rails server
```

Open the application in your browser:

```text
http://localhost:3000
```

## Tests

Run the Rails test suite with:

```bash
bin/rails test
```

Feature-specific tests are being developed as the application progresses.

## Current Features and Development Plan

- [x] Rails application scaffold
- [x] Board, Page, and Drawing models
- [x] PostgreSQL database configuration and migration
- [ ] Interactive canvas drawing
- [ ] Drawing persistence
- [ ] Eraser and additional drawing tools
- [ ] Real-time collaboration with Action Cable
- [ ] Multiple pages per board
- [ ] Testing and UI improvements
- [ ] Production deployment

## Deployment

Deployment configuration is planned.

The production environment will require:

- A PostgreSQL database
- Production environment variables
- A secure database password
- WebSocket support for Action Cable
- A production hosting provider

Do not commit passwords, API keys, or other secrets to the repository.
