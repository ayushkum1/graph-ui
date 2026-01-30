import { Injectable } from '@angular/core';
import { State, WorkflowGraph } from '../models/graph.model';

@Injectable({
  providedIn: 'root',
})
export class GraphEngineService {
  readonly RECT_WIDTH = 150;
  readonly RECT_HEIGHT = 60;
  readonly CIRCLE_RADIUS = 25;
  readonly HORIZONTAL_GAP = 120;
  readonly VERTICAL_GAP = 160;
  readonly MARGIN_LEFT = 100;
  readonly MARGIN_TOP = 100;

  calculateLayout(graph: WorkflowGraph): State[] {
    const { states, transitions } = graph;
    const H_GAP = this.RECT_WIDTH + this.HORIZONTAL_GAP;
    const V_GAP = 120;

    const stateInfo = new Map<number, { col: number; lane: number }>();
    const laneOccupancy: number[] = []; // Tracks the next available column for each lane

    // Function to find the first available lane at a specific column
    const findAvailableLane = (col: number) => {
      let lane = 0;
      while (laneOccupancy[lane] > col) lane++;
      return lane;
    };

    states.forEach((state) => {
      const incoming = transitions.filter(
        (t) => t.TARGET_STATE_ID === state.id
      );

      if (incoming.length === 0) {
        // START
        stateInfo.set(state.id, { col: 0, lane: 0 });
        laneOccupancy[0] = 1;
      } else if (incoming.length > 1) {
        // JOIN HUB
        const maxIncomingCol = Math.max(
          ...incoming.map((t) => stateInfo.get(t.SOURCE_STATE_ID)!.col)
        );
        const targetCol = maxIncomingCol + 1;
        stateInfo.set(state.id, { col: targetCol, lane: 0 }); // Joins usually return to Lane 0
        laneOccupancy[0] = targetCol + 1;
      } else {
        // NORMAL or FORK SIBLING
        const source = stateInfo.get(incoming[0].SOURCE_STATE_ID)!;
        const isFork =
          transitions.filter(
            (t) => t.SOURCE_STATE_ID === incoming[0].SOURCE_STATE_ID
          ).length > 1;

        let targetCol = source.col + 1;
        let targetLane = source.lane;

        if (isFork) {
          targetLane = findAvailableLane(targetCol);
        }

        stateInfo.set(state.id, { col: targetCol, lane: targetLane });
        laneOccupancy[targetLane] = targetCol + 1;
      }
    });

    // Calculate coordinates based on grid
    const maxLane = laneOccupancy.length - 1;
    return states.map((state) => {
      const { col, lane } = stateInfo.get(state.id)!;
      return {
        ...state,
        x: this.MARGIN_LEFT + col * H_GAP + this.RECT_WIDTH / 2,
        y: 400 + (lane - maxLane / 2) * V_GAP,
      };
    });
  }
}
