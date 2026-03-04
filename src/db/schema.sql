-- Wedding RSVP Database Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabela zaproszeń
CREATE TABLE invitations (
    id SERIAL PRIMARY KEY,
    token UUID UNIQUE NOT NULL DEFAULT uuid_generate_v4(),
    responded BOOLEAN DEFAULT FALSE,
    can_add_plus_one BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela gości
CREATE TABLE guests (
    id SERIAL PRIMARY KEY,
    invitation_id INTEGER NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    is_child BOOLEAN DEFAULT FALSE,
    display_order INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela odpowiedzi
CREATE TABLE responses (
    id SERIAL PRIMARY KEY,
    guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
    is_attending BOOLEAN NOT NULL,
    attending_poprawiny BOOLEAN,
    allergies TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indeksy
CREATE INDEX idx_invitations_token ON invitations(token);
CREATE INDEX idx_guests_invitation_id ON guests(invitation_id);
CREATE INDEX idx_responses_guest_id ON responses(guest_id);