export type PaymentStatus = "completed";

export interface SyntheticSubmit {
  request_id: string;
  order_reference: string;
  amount: "1.00";
  asset: "synthetic:stablecoin";
}

export interface RecoveryResolved {
  outcome: "resolved";
  paymentId: string;
  status: string;
}

export interface RecoveryUnresolved {
  outcome: "unresolved";
  reason: "not_found";
}

export interface ClientAttempt {
  version: 1;
  orderReference: string;
  requestId: string;
  createdAt: string;
  recovery?: RecoveryResolved | RecoveryUnresolved;
}

export interface PaymentRecord {
  requestId: string;
  orderReference: string;
  paymentId: string;
  status: PaymentStatus;
}

export interface GatewayRequestLog {
  method: string;
  path: string;
}

export interface GatewayState {
  submitCount: number;
  writeCount: number;
  resolveCount: number;
  statusCount: number;
  records: PaymentRecord[];
  requests: GatewayRequestLog[];
}

export const emptyGatewayState = (): GatewayState => ({
  submitCount: 0,
  writeCount: 0,
  resolveCount: 0,
  statusCount: 0,
  records: [],
  requests: [],
});
