-- Ημερολόγιο και ανταλλαγές ημερών: τα διαβάζει και τα γράφει ο server.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE custody_schedule, swap_requests TO service_role;
GRANT SELECT ON TABLE cases, profiles TO service_role;

-- Ο παλιός trigger έκανε μη έγκυρη μετατροπή ημερομηνίας και μπλόκαρε την έγκριση.
-- Το ημερολόγιο υπολογίζει πλέον τις ανταλλαγές από τα εγκεκριμένα αιτήματα.
DROP TRIGGER IF EXISTS swap_approval_trigger ON swap_requests;
