export type ComponentCategory =
  | "compute"
  | "storage"
  | "network"
  | "security"
  | "api"
  | "messaging"
  | "devops";

export interface ComponentDefinition {
  id: string;
  label: string;
  description: string;
  category: ComponentCategory;
  iconKey: string;
  width: number;
  height: number;
}

export const COMPONENT_CATALOG: ComponentDefinition[] = [
  {
    id: "compute-vm",
    label: "Virtual Machine",
    description: "General purpose compute host",
    category: "compute",
    iconKey: "server",
    width: 200,
    height: 72
  },
  {
    id: "compute-container",
    label: "Container Service",
    description: "Containerized workload execution",
    category: "compute",
    iconKey: "box",
    width: 200,
    height: 72
  },
  {
    id: "compute-function",
    label: "Serverless Function",
    description: "Event-driven function",
    category: "compute",
    iconKey: "bolt",
    width: 200,
    height: 72
  },
  {
    id: "storage-sql",
    label: "SQL Database",
    description: "Relational transactional storage",
    category: "storage",
    iconKey: "database",
    width: 200,
    height: 72
  },
  {
    id: "storage-nosql",
    label: "NoSQL Database",
    description: "Document or key-value storage",
    category: "storage",
    iconKey: "database",
    width: 200,
    height: 72
  },
  {
    id: "storage-cache",
    label: "Cache",
    description: "In-memory cache tier",
    category: "storage",
    iconKey: "memory",
    width: 200,
    height: 72
  },
  {
    id: "network-lb",
    label: "Load Balancer",
    description: "Traffic distribution layer",
    category: "network",
    iconKey: "shuffle",
    width: 200,
    height: 72
  },
  {
    id: "network-cdn",
    label: "CDN",
    description: "Edge content delivery",
    category: "network",
    iconKey: "globe",
    width: 200,
    height: 72
  },
  {
    id: "network-gateway",
    label: "Gateway",
    description: "Ingress or egress routing gateway",
    category: "network",
    iconKey: "route",
    width: 200,
    height: 72
  },
  {
    id: "security-firewall",
    label: "Firewall",
    description: "Network traffic filtering",
    category: "security",
    iconKey: "shield",
    width: 200,
    height: 72
  },
  {
    id: "security-waf",
    label: "WAF",
    description: "Web application firewall",
    category: "security",
    iconKey: "shield",
    width: 200,
    height: 72
  },
  {
    id: "security-secrets",
    label: "Secrets Manager",
    description: "Secure credential vault",
    category: "security",
    iconKey: "key",
    width: 200,
    height: 72
  },
  {
    id: "api-gateway",
    label: "API Gateway",
    description: "Central API ingress and policies",
    category: "api",
    iconKey: "brackets",
    width: 200,
    height: 72
  },
  {
    id: "api-service",
    label: "Service API",
    description: "Application service endpoint",
    category: "api",
    iconKey: "link",
    width: 200,
    height: 72
  },
  {
    id: "messaging-queue",
    label: "Queue",
    description: "Asynchronous task queue",
    category: "messaging",
    iconKey: "layers",
    width: 200,
    height: 72
  },
  {
    id: "messaging-topic",
    label: "Topic",
    description: "Pub/sub topic",
    category: "messaging",
    iconKey: "broadcast",
    width: 200,
    height: 72
  },
  {
    id: "messaging-stream",
    label: "Event Stream",
    description: "Ordered event stream pipeline",
    category: "messaging",
    iconKey: "pulse",
    width: 200,
    height: 72
  },
  {
    id: "devops-cicd",
    label: "CI/CD Pipeline",
    description: "Build and deployment automation",
    category: "devops",
    iconKey: "workflow",
    width: 200,
    height: 72
  },
  {
    id: "devops-logs",
    label: "Log Collector",
    description: "Centralized logging system",
    category: "devops",
    iconKey: "scroll",
    width: 200,
    height: 72
  },
  {
    id: "devops-monitoring",
    label: "Monitoring",
    description: "Metrics and alerting",
    category: "devops",
    iconKey: "activity",
    width: 200,
    height: 72
  }
];

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  compute: "Compute",
  storage: "Storage",
  network: "Network",
  security: "Security",
  api: "API",
  messaging: "Messaging",
  devops: "DevOps"
};
