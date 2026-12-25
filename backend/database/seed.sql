INSERT INTO categories (name, description)
VALUES
  ('Plumbing', 'Plumbing installation, maintenance, and repairs.'),
  ('Electrical', 'Residential electrical installation and repairs.'),
  ('Cleaning', 'Home cleaning and related services.'),
  ('Carpentry', 'Furniture, woodwork, and carpentry services.'),
  ('Painting', 'Interior and exterior painting services.'),
  ('AC Repair', 'Air conditioning installation and repair.'),
  ('Home Appliance Repair', 'Repair and maintenance of household appliances.'),
  ('Pest Control', 'Pest inspection, prevention, and treatment.')
ON CONFLICT (name) DO NOTHING;
