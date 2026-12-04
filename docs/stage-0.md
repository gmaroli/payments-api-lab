# Stage 0: setup

## Done when

- [ ] `docker compose up` starts both containers on the Mac, and they report healthy
- [ ] Create returns 201, and get returns the same payment
- [ ] Bad input returns 400, and an unknown ID returns 404, in the same error format
- [ ] The payment is visible in the database with SQL
- [ ] The same requests give the same results in Codespaces
- [ ] No secrets are in the repo
- [ ] I sent the requests myself and can explain each response

## Exercises

Write down the status code and body you expect **before** sending each request.
`-i` shows the status line and headers.

```bash
curl -i -X POST http://localhost:3100/v1/payments \
  -H 'content-type: application/json' \
  -d '{"amount": 1048, "currency": "USD"}'
```

1. Send the request above. Which response header tells you where the new payment is?
2. Fetch that payment with a GET request that you write yourself.
3. Try these amounts: `10.48`, `"1048"`, `0`, `-5`, and no amount at all.
4. Find the largest accepted JPY amount, and the first rejected one.
5. Try `10.00` as the amount. Is the result what you expected? Would you raise a bug?
6. Break two fields at once. How many problems does the response report?
7. Ask for a payment that does not exist, then for `/v1/payments/abc`. Why do they differ?
8. Find your payment in the database:

   ```bash
   docker compose exec payment-db psql -U lab -d payments -c 'SELECT * FROM payments;'
   ```

9. Copy the `traceId` from an error and find it in `docker compose logs payment-service`.
