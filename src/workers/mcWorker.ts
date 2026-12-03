import {
  RebalancePlanResult,
  SimulationRequest,
  SimulationResult,
  optimizeFleetRebalance,
  runSimulation,
} from "../lib/mcEngine";

export type WorkerInboundMessage =
  | {
      type: "simulate";
      requestId: number;
      payload: SimulationRequest;
    }
  | {
      type: "rebalance";
      requestId: number;
      payload: {
        simulation: SimulationRequest;
        maxMoves?: number;
      };
    };

export type WorkerOutboundMessage =
  | {
      type: "progress";
      requestId: number;
      completed: number;
      total: number;
      interimBreachProb: number;
    }
  | {
      type: "simulate_result";
      requestId: number;
      result: SimulationResult;
    }
  | {
      type: "rebalance_result";
      requestId: number;
      result: RebalancePlanResult;
    }
  | {
      type: "error";
      requestId: number;
      message: string;
    };

const ctx = self as unknown as {
  onmessage: ((ev: MessageEvent<WorkerInboundMessage>) => void) | null;
  postMessage: (msg: WorkerOutboundMessage) => void;
};

ctx.onmessage = (ev: MessageEvent<WorkerInboundMessage>) => {
  const msg = ev.data;
  try {
    if (msg.type === "simulate") {
      const result = runSimulation(msg.payload, (completed, total, interimBreachProb) => {
        ctx.postMessage({
          type: "progress",
          requestId: msg.requestId,
          completed,
          total,
          interimBreachProb,
        });
      });
      ctx.postMessage({
        type: "simulate_result",
        requestId: msg.requestId,
        result,
      });
    } else if (msg.type === "rebalance") {
      const result = optimizeFleetRebalance(msg.payload.simulation, msg.payload.maxMoves ?? 24);
      ctx.postMessage({
        type: "rebalance_result",
        requestId: msg.requestId,
        result,
      });
    }
  } catch (err) {
    ctx.postMessage({
      type: "error",
      requestId: msg.requestId,
      message: err instanceof Error ? err.message : "Worker execution failed",
    });
  }
};
