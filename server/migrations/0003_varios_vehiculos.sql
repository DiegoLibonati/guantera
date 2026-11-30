ALTER TABLE accounts ADD COLUMN vehicle_count smallint NOT NULL DEFAULT 0 CHECK (vehicle_count BETWEEN 0 AND 20);
UPDATE accounts SET vehicle_count = 1 WHERE id IN (SELECT account_id FROM vehicles);
ALTER TABLE vehicles DROP CONSTRAINT vehicles_account_id_key;
ALTER TABLE vehicles ADD COLUMN request_id uuid;
UPDATE vehicles SET request_id = gen_random_uuid();
ALTER TABLE vehicles ALTER COLUMN request_id SET NOT NULL;
ALTER TABLE vehicles ADD CONSTRAINT vehicles_account_id_plate_key UNIQUE (account_id, plate);
ALTER TABLE vehicles ADD CONSTRAINT vehicles_account_id_request_id_key UNIQUE (account_id, request_id);
