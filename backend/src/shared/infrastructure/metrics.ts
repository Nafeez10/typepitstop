import client from 'prom-client';

export const metricsRegistry = new client.Registry();

client.collectDefaultMetrics({
  register: metricsRegistry,
  prefix: 'typepitstop_',
});

export const activeWsConnectionsGauge = new client.Gauge({
  name: 'typepitstop_ws_connections_active',
  help: 'Number of active WebSocket connections on this instance',
  registers: [metricsRegistry],
});

export const activeRoomsGauge = new client.Gauge({
  name: 'typepitstop_race_rooms_active',
  help: 'Number of active race rooms tracked on this instance',
  registers: [metricsRegistry],
});

export const authEventsCounter = new client.Counter({
  name: 'typepitstop_auth_events_total',
  help: 'Count of authentication lifecycle events',
  labelNames: ['event', 'outcome'] as const,
  registers: [metricsRegistry],
});

export const raceDurationHistogram = new client.Histogram({
  name: 'typepitstop_race_duration_seconds',
  help: 'Distribution of completed multiplayer race durations in seconds',
  buckets: [5, 10, 20, 30, 45, 60, 90, 120],
  registers: [metricsRegistry],
});

