/**
 * Core domain types for Project A.R.E.S. (Autonomous Relief Emergency Swarm).
 * Strictly typed with zero `any` usage.
 */

export type SupplyType = "Water" | "Medical Kits" | "Food Rations" | "Power Units";

export type SeverityLevel = "Critical" | "High" | "Moderate";

export type VehicleType = "TRUCK" | "DRONE";

export type VehicleStatus = "IDLE" | "EN_ROUTE" | "DELIVERING" | "RETURNING" | "GROUNDED";

export type OrderStatus =
  | "PENDING_APPROVAL"
  | "DISPATCHED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "REROUTED"
  | "BLOCKED";

export type AgentRole =
  | "WEATHER_HAZARD"
  | "SUPPLY_INVENTORY"
  | "SAFE_ROUTING"
  | "FLEET_DISPATCH"
  | "COMMANDER";

export type ScenarioType =
  | "FLASH_FLOOD"
  | "BLOCK_HIGHWAY"
  | "MEDICAL_SOS"
  | "SEVERE_WIND"
  | "RESET"
  | "TOGGLE_AUTONOMY"
  | "APPROVE_ORDER"
  | "FORCE_REROUTE";

export type SimulationSpeed = 1 | 2 | 0; // 0 = paused

export interface Coordinates {
  /** Normalized SVG X coordinate (0-1000) */
  x: number;
  /** Normalized SVG Y coordinate (0-600) */
  y: number;
}

export type NodeKind = "HUB" | "ZONE" | "JUNCTION";

export interface MapNode {
  id: string;
  name: string;
  kind: NodeKind;
  coords: Coordinates;
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  baseRisk: number; // 0 to 100
  blocked: boolean;
  blockReason?: string;
  isHighway?: boolean;
  isBridge?: boolean;
}

export type SupplyInventory = Record<SupplyType, number>;

export interface SupplyHub {
  id: string;
  nodeId: string;
  name: string;
  shortCode: string;
  coords: Coordinates;
  inventory: SupplyInventory;
  maxCapacity: SupplyInventory;
}

export interface ReliefZone {
  id: string;
  nodeId: string;
  name: string;
  shortCode: string;
  coords: Coordinates;
  severity: SeverityLevel;
  populationAffected: number;
  activeNeed: SupplyType;
}

export interface Vehicle {
  id: string;
  callsign: string;
  type: VehicleType;
  status: VehicleStatus;
  homeHubId: string;
  currentNodeId: string;
  coords: Coordinates;
  routeNodeIds: string[];
  routeIndex: number;
  progressOnSegment: number; // 0..1
  assignedOrderId: string | null;
  batteryOrFuelPct: number;
  speedKmh: number;
  isAerial: boolean;
}

export interface ReliefOrder {
  id: string;
  zoneId: string;
  zoneName: string;
  hubId: string | null;
  hubName: string | null;
  supplyType: SupplyType;
  quantity: number;
  urgency: SeverityLevel;
  status: OrderStatus;
  assignedVehicleId: string | null;
  assignedVehicleCallsign: string | null;
  routeNodeIds: string[];
  etaMinutes: number;
  safetyScore: number; // 0..100
  isDroneAirlift: boolean;
  createdAt: string;
  requiresApproval: boolean;
  notes?: string;
}

export interface WeatherState {
  condition: "CLEAR" | "STORM" | "FLASH_FLOOD" | "SEVERE_WIND";
  rainfallMmHr: number;
  windSpeedKmh: number;
  dronesGrounded: boolean;
  stormCells: Array<{
    id: string;
    label: string;
    cx: number;
    cy: number;
    radius: number;
    intensity: "MODERATE" | "SEVERE";
  }>;
  floodZones: Array<{
    id: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  agent: AgentRole;
  agentLabel: string;
  message: string;
  targetAgent?: AgentRole;
  orderId?: string;
  severity: "info" | "warning" | "critical" | "success";
  aiPowered?: boolean;
}

export interface TacticalBriefing {
  summary: string;
  recommendedAction: string;
  riskAssessment: string;
  source: "gemini" | "deterministic";
  model: string;
  generatedAt: string;
}

export interface SwarmKPIs {
  activeMissions: number;
  suppliesDelivered: number;
  avgDeliveryEtaMin: number;
  roadsBlocked: number;
  swarmEfficiencyPct: number;
}

export interface SwarmState {
  version: number;
  lastUpdated: string;
  autonomousMode: boolean;
  nodes: MapNode[];
  edges: RoadEdge[];
  hubs: SupplyHub[];
  zones: ReliefZone[];
  vehicles: Vehicle[];
  orders: ReliefOrder[];
  weather: WeatherState;
  agentLogs: AgentLogEntry[];
  briefing: TacticalBriefing;
  kpis: SwarmKPIs;
}

export interface RouteResult {
  found: boolean;
  mode: "GROUND" | "DRONE" | "BLOCKED";
  nodeIds: string[];
  edgeIds: string[];
  totalDistanceKm: number;
  etaMinutes: number;
  safetyScore: number;
  reason: string;
}
