insert into component_catalog (id, category, label, icon_key, default_data, is_active)
values
  ('compute-vm', 'compute', 'Virtual Machine', 'server', '{}'::jsonb, true),
  ('compute-container', 'compute', 'Container Service', 'box', '{}'::jsonb, true),
  ('compute-function', 'compute', 'Serverless Function', 'bolt', '{}'::jsonb, true),
  ('storage-sql', 'storage', 'SQL Database', 'database', '{}'::jsonb, true),
  ('storage-nosql', 'storage', 'NoSQL Database', 'database', '{}'::jsonb, true),
  ('storage-cache', 'storage', 'Cache', 'memory', '{}'::jsonb, true),
  ('network-lb', 'network', 'Load Balancer', 'shuffle', '{}'::jsonb, true),
  ('network-cdn', 'network', 'CDN', 'globe', '{}'::jsonb, true),
  ('network-gateway', 'network', 'Gateway', 'route', '{}'::jsonb, true),
  ('security-firewall', 'security', 'Firewall', 'shield', '{}'::jsonb, true),
  ('security-waf', 'security', 'WAF', 'shield', '{}'::jsonb, true),
  ('security-secrets', 'security', 'Secrets Manager', 'key', '{}'::jsonb, true),
  ('api-gateway', 'api', 'API Gateway', 'brackets', '{}'::jsonb, true),
  ('api-service', 'api', 'Service API', 'link', '{}'::jsonb, true),
  ('messaging-queue', 'messaging', 'Queue', 'layers', '{}'::jsonb, true),
  ('messaging-topic', 'messaging', 'Topic', 'broadcast', '{}'::jsonb, true),
  ('messaging-stream', 'messaging', 'Event Stream', 'pulse', '{}'::jsonb, true),
  ('devops-cicd', 'devops', 'CI/CD Pipeline', 'workflow', '{}'::jsonb, true),
  ('devops-logs', 'devops', 'Log Collector', 'scroll', '{}'::jsonb, true),
  ('devops-monitoring', 'devops', 'Monitoring', 'activity', '{}'::jsonb, true)
on conflict (id) do update
set
  category = excluded.category,
  label = excluded.label,
  icon_key = excluded.icon_key,
  default_data = excluded.default_data,
  is_active = excluded.is_active;
