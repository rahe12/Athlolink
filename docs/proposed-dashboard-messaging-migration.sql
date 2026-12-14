-- Superseded by migrations/002_athlete_dashboard_workflows.sql.
-- Minimal persistent messaging schema. Existing users remain the identity source.

BEGIN;

CREATE TABLE conversations (
    conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    subject VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE conversation_participants (
    conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_read_at TIMESTAMPTZ,
    PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
    message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL,
    sender_user_id UUID NOT NULL,
    body TEXT NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 10000),
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    edited_at TIMESTAMPTZ,
    CONSTRAINT fk_message_sender_is_participant
        FOREIGN KEY (conversation_id, sender_user_id)
        REFERENCES conversation_participants(conversation_id, user_id)
        ON DELETE CASCADE
);

CREATE INDEX idx_conversation_participants_user ON conversation_participants(user_id, conversation_id);
CREATE INDEX idx_messages_conversation_time ON messages(conversation_id, sent_at DESC);

COMMIT;
