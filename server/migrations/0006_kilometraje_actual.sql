ALTER TABLE vehicles
  ADD COLUMN current_km integer CHECK (current_km BETWEEN 0 AND 2000000),
  ADD COLUMN current_km_date date CHECK (current_km_date >= DATE '1900-01-01'),
  ADD CONSTRAINT vehicles_current_km_pair_check
    CHECK ((current_km IS NULL) = (current_km_date IS NULL));

UPDATE vehicles v SET current_km = s.km, current_km_date = s.date
FROM (
  SELECT DISTINCT ON (vehicle_id) vehicle_id, km, date
  FROM services
  ORDER BY vehicle_id, km DESC, date DESC
) s
WHERE v.id = s.vehicle_id;
