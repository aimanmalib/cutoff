"use client";

import { useEffect, useReducer } from "react";
import { demo, scenarioById, type Scenario, type Step } from "@/lib/config";

// One payment run, played against the clock. The same machine drives the hero, the judge path and the demo stage.
export type Phase = "idle" | "running" | "arrived" | "failed";
export type RunState = { phase: Phase; step: number; auto: boolean; runId: number };
export type RunAction = { type: "play" | "next" | "reset" | "tick" | "finish" };

export const idle: RunState = { phase: "idle", step: -1, auto: false, runId: 0 };

/** Complete the step in progress: move on, arrive, or fail where the scenario says so. */
export function advance(state: RunState, scenario: Scenario, steps: Step[]): RunState {
  if (state.phase !== "running") return state;
  if (scenario.failsAt === steps[state.step].id) return { ...state, phase: "failed" };
  const step = state.step + 1;
  return step >= steps.length ? { ...state, phase: "arrived", step } : { ...state, step };
}

export function reduce(state: RunState, action: RunAction, scenario: Scenario, steps: Step[] = demo.steps): RunState {
  const fresh = (auto: boolean): RunState => ({ phase: "running", step: 0, auto, runId: state.runId + 1 });
  switch (action.type) {
    case "play":
      return state.phase === "running" ? { ...state, auto: true } : fresh(true);
    case "next":
      return state.phase === "running" ? { ...advance(state, scenario, steps), auto: false } : fresh(false);
    case "tick":
      return state.auto ? advance(state, scenario, steps) : state;
    case "finish": {
      let s = fresh(false);
      while (s.phase === "running") s = advance(s, scenario, steps);
      return s;
    }
    case "reset":
      return { ...idle, runId: state.runId + 1 };
  }
}

/** Seconds of simulated bank time that have passed. */
export function simElapsed(state: RunState, scenario: Scenario, steps: Step[] = demo.steps): number {
  if (state.phase === "idle") return 0;
  const done = steps.slice(0, state.step).reduce((sum, s) => sum + s.simSeconds, 0);
  if (state.phase === "failed") return done + (scenario.simSecondsAtFail ?? steps[state.step].simSeconds);
  return done;
}

/** What the customer actually sent, in whole currency units. */
export const paidAmount = (amount: number, scenario: Scenario) => Math.floor(amount * scenario.paidRatio);

export type Outcome = "idle" | "waiting" | "arrived" | "short" | "expired";
export function outcome(state: RunState, scenario: Scenario): Outcome {
  if (state.phase === "idle") return "idle";
  if (state.phase === "arrived") return "arrived";
  if (state.phase === "failed") return scenario.paidRatio > 0 ? "short" : "expired";
  return "waiting";
}

/** True once the step with this id is complete. */
export function reached(state: RunState, id: string, steps: Step[] = demo.steps): boolean {
  const index = steps.findIndex((s) => s.id === id);
  return state.phase !== "idle" && state.step > index;
}

export function useRun(scenarioId: string) {
  const scenario = scenarioById(scenarioId);
  const [state, dispatch] = useReducer((s: RunState, a: RunAction) => reduce(s, a, scenario), idle);
  useEffect(() => {
    if (state.phase !== "running" || !state.auto) return;
    const timer = setTimeout(() => dispatch({ type: "tick" }), demo.steps[state.step].ms);
    return () => clearTimeout(timer);
  }, [state.phase, state.step, state.auto, state.runId]);
  return { state, scenario, dispatch };
}
