/**
 * Google Cloud Logging-compatible structured JSON logger.
 * Outputs single-line JSON to stdout/stderr with Cloud Logging severity fields.
 */

export type LogSeverity = "DEBUG" | "INFO" | "WARNING" | "ERROR" | "CRITICAL";

export interface StructuredLogPayload {
  severity: LogSeverity;
  message: string;
  component: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

/**
 * Emit a structured JSON log entry compatible with Google Cloud Run & Cloud Logging.
 */
export function logEvent(
  severity: LogSeverity,
  component: string,
  message: string,
  metadata?: Record<string, unknown>
): void {
  const entry: StructuredLogPayload = {
    severity,
    message,
    component,
    timestamp: new Date().toISOString(),
    ...(metadata ? { metadata } : {}),
  };

  const serialized = JSON.stringify(entry);
  if (severity === "ERROR" || severity === "CRITICAL") {
    console.error(serialized);
  } else {
    console.log(serialized);
  }
}
