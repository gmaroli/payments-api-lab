#!/usr/bin/env bash
# Creates a payment, reads it back and prints both. Run it on any machine.
set -euo pipefail
BASE_URL="${BASE_URL:-http://localhost:3100}"

created=$(curl -sS --fail-with-body -X POST "$BASE_URL/v1/payments" \
  -H 'content-type: application/json' \
  -d '{"amount": 1048, "currency": "USD", "reference": "stage-0"}')
echo "Created: $created"

id=$(echo "$created" | jq -r .id)
echo "Fetched: $(curl -sS --fail-with-body "$BASE_URL/v1/payments/$id")"
