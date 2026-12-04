CREATE TABLE IF NOT EXISTS payments (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  amount      bigint      NOT NULL CHECK (amount > 0),  -- minor units: 1048 USD = 10.48
  currency    char(3)     NOT NULL,
  reference   varchar(50),
  status      text        NOT NULL DEFAULT 'CREATED',
  created_at  timestamptz NOT NULL DEFAULT now()
);
