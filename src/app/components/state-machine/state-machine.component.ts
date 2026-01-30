import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { State, Transition } from '../../models/graph.model';

@Component({
  selector: 'app-state-machine',
  templateUrl: './state-machine.component.html',
  styleUrls: ['./state-machine.component.css'],
})
export class StateMachineComponent implements OnInit {
  @ViewChild('container') container!: ElementRef;

  positionedStates: State[] = [];
  transitions: Transition[] = [];
  zoomLevel: number = 1.0;

  // Layout Constants
  readonly RECT_WIDTH = 150;
  readonly RECT_HEIGHT = 60;
  readonly CIRCLE_RADIUS = 25;
  readonly H_GAP = 140;
  readonly V_GAP = 120;
  readonly MARGIN_LEFT = 100;
  readonly CENTER_Y = 400;

  ngOnInit(): void {
    const rawStates: State[] = [
      { id: 1, name: 'START', type: 'start' },
      { id: 2, name: 'FORK_HUB', type: 'normal' },
      { id: 3, name: 'PATH_A', type: 'normal' },
      { id: 4, name: 'PATH_B', type: 'normal' },
      { id: 5, name: 'B_EXT', type: 'normal' },
      { id: 6, name: 'PATH_C', type: 'normal' },
      { id: 10, name: 'PATH_C_2', type: 'normal' },
      { id: 12, name: 'PATH_C_3', type: 'normal' },
      { id: 11, name: 'PATH_C_STOP', type: 'end' },
      { id: 7, name: 'PATH_D', type: 'normal' },
      { id: 8, name: 'JOIN_HUB', type: 'normal' },
      { id: 9, name: 'END', type: 'end' },
    ];

    // Note: '...rest' replaced with actual model properties
    this.transitions = [
      {
        TRANSITION_ID: 1,
        SOURCE: 'START',
        SOURCE_STATE_ID: 1,
        TARGET: 'FORK_HUB',
        TARGET_STATE_ID: 2,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'Init',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 2,
        SOURCE: 'FORK_HUB',
        SOURCE_STATE_ID: 2,
        TARGET: 'PATH_A',
        TARGET_STATE_ID: 3,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'A',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 3,
        SOURCE: 'FORK_HUB',
        SOURCE_STATE_ID: 2,
        TARGET: 'PATH_B',
        TARGET_STATE_ID: 4,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'B',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 4,
        SOURCE: 'FORK_HUB',
        SOURCE_STATE_ID: 2,
        TARGET: 'PATH_C',
        TARGET_STATE_ID: 6,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'C',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 5,
        SOURCE: 'FORK_HUB',
        SOURCE_STATE_ID: 2,
        TARGET: 'PATH_D',
        TARGET_STATE_ID: 7,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'D',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 6,
        SOURCE: 'PATH_B',
        SOURCE_STATE_ID: 4,
        TARGET: 'B_EXT',
        TARGET_STATE_ID: 5,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'Extend',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 12,
        SOURCE: 'PATH_C',
        SOURCE_STATE_ID: 6,
        TARGET: 'PATH_C_2',
        TARGET_STATE_ID: 10,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'Next',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 14,
        SOURCE: 'PATH_C_2',
        SOURCE_STATE_ID: 10,
        TARGET: 'PATH_C_3',
        TARGET_STATE_ID: 12,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'Next',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 13,
        SOURCE: 'PATH_C_3',
        SOURCE_STATE_ID: 12,
        TARGET: 'PATH_C_STOP',
        TARGET_STATE_ID: 11,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'Stop',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 7,
        SOURCE: 'PATH_A',
        SOURCE_STATE_ID: 3,
        TARGET: 'JOIN_HUB',
        TARGET_STATE_ID: 8,
        DEF_WORKFLOW_ID: 1,
        EVENT: null,
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 1,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 8,
        SOURCE: 'B_EXT',
        SOURCE_STATE_ID: 5,
        TARGET: 'JOIN_HUB',
        TARGET_STATE_ID: 8,
        DEF_WORKFLOW_ID: 1,
        EVENT: null,
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 1,
        APPLY_ACTIVITY: 0,
      },
      // {
      //   TRANSITION_ID: 100,
      //   SOURCE: 'PATH_C3',
      //   SOURCE_STATE_ID: 12,
      //   TARGET: 'JOIN_HUB',
      //   TARGET_STATE_ID: 8,
      //   DEF_WORKFLOW_ID: 1,
      //   EVENT: null,
      //   APPLY_ACTION: 0,
      //   APPLY_GUARD: 0,
      //   APPLY_JUNCTION: 0,
      //   JUNCTION_INDEX: 0,
      //   APPLY_JOIN: 1,
      //   APPLY_ACTIVITY: 0,
      // },
      {
        TRANSITION_ID: 10,
        SOURCE: 'PATH_D',
        SOURCE_STATE_ID: 7,
        TARGET: 'JOIN_HUB',
        TARGET_STATE_ID: 8,
        DEF_WORKFLOW_ID: 1,
        EVENT: null,
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 1,
        APPLY_ACTIVITY: 0,
      },
      {
        TRANSITION_ID: 11,
        SOURCE: 'JOIN_HUB',
        SOURCE_STATE_ID: 8,
        TARGET: 'END',
        TARGET_STATE_ID: 9,
        DEF_WORKFLOW_ID: 1,
        EVENT: 'Finish',
        APPLY_ACTION: 0,
        APPLY_GUARD: 0,
        APPLY_JUNCTION: 0,
        JUNCTION_INDEX: 0,
        APPLY_JOIN: 0,
        APPLY_ACTIVITY: 0,
      },
    ];

    this.calculateLayout(rawStates);
  }

  ngAfterViewInit() {
    // Initial zoom to fit once view is ready
    setTimeout(() => this.zoomToFit(), 100);
  }

  // --- ZOOM LOGIC ---
  zoomToFit() {
    if (this.positionedStates.length === 0) return;

    const maxX =
      Math.max(...this.positionedStates.map((s) => s.x!)) + this.MARGIN_LEFT;
    const containerWidth = this.container.nativeElement.offsetWidth;

    // Calculate scale to fit width with some padding
    const scale = (containerWidth - 40) / maxX;
    this.zoomLevel = Math.min(scale, 1.2); // Don't zoom in more than 120%
  }

  handleZoom(delta: number) {
    this.zoomLevel = Math.max(0.2, Math.min(2.0, this.zoomLevel + delta));
  }

  // --- LAYOUT ENGINE (No Wrapping) ---
  calculateLayout(states: State[]): void {
    const stateInfo = new Map<
      number,
      { col: number; lane: number; isFailedPocket: boolean }
    >();
    const laneOccupancy: number[] = [];

    const findAvailableLane = (col: number) => {
      let lane = 0;
      while (laneOccupancy[lane] !== undefined && laneOccupancy[lane] > col)
        lane++;
      return lane;
    };

    states.forEach((state) => {
      const incoming = this.transitions.filter(
        (t) => t.TARGET_STATE_ID === state.id
      );

      // Check if this is a Failed state looping back to its parent
      const isFailedPocket =
        state.type === 'failed' &&
        this.transitions.some(
          (t) =>
            t.SOURCE_STATE_ID === state.id &&
            t.TARGET_STATE_ID === incoming[0]?.SOURCE_STATE_ID
        );

      if (incoming.length === 0) {
        stateInfo.set(state.id, { col: 0, lane: 0, isFailedPocket: false });
        laneOccupancy[0] = 1;
      } else if (isFailedPocket) {
        // POSITION: Same column as parent, but one lane below
        const sourcePos = stateInfo.get(incoming[0].SOURCE_STATE_ID)!;
        stateInfo.set(state.id, {
          col: sourcePos.col,
          lane: sourcePos.lane + 1, // Shift down
          isFailedPocket: true,
        });
      } else {
        const incoming = this.transitions.filter(
          (t) => t.TARGET_STATE_ID === state.id
        );

        if (incoming.length === 0) {
          stateInfo.set(state.id, { col: 0, lane: 0, isFailedPocket: false });
          laneOccupancy[0] = 1;
        } else if (incoming.length > 1) {
          const maxInCol = Math.max(
            ...incoming.map((t) => stateInfo.get(t.SOURCE_STATE_ID)?.col || 0)
          );
          stateInfo.set(state.id, {
            col: maxInCol + 1,
            lane: 0,
            isFailedPocket: false,
          });
          laneOccupancy[0] = maxInCol + 2;
        } else {
          const sourceId = incoming[0].SOURCE_STATE_ID;
          const sourcePos = stateInfo.get(sourceId)!;
          const siblings = this.transitions.filter(
            (t) => t.SOURCE_STATE_ID === sourceId
          );
          let targetCol = sourcePos.col + 1;
          let targetLane = sourcePos.lane;

          if (siblings.length > 1) targetLane = findAvailableLane(targetCol);

          stateInfo.set(state.id, {
            col: targetCol,
            lane: targetLane,
            isFailedPocket: false,
          });
          laneOccupancy[targetLane] = Math.max(
            laneOccupancy[targetLane] || 0,
            targetCol + 1
          );
        }
      }
    });

    const totalLanes = laneOccupancy.length;
    this.positionedStates = states.map((state) => {
      const pos = stateInfo.get(state.id)!;
      return {
        ...state,
        x:
          this.MARGIN_LEFT +
          pos.col * (this.RECT_WIDTH + this.H_GAP) +
          this.RECT_WIDTH / 2,
        y: this.CENTER_Y + (pos.lane - (totalLanes - 1) / 2) * this.V_GAP,
      };
    });
  }

  getConnector(id: number, isSource: boolean) {
    const s = this.positionedStates.find((st) => st.id === id);
    if (!s) return { x: 0, y: 0 };
    const offset = isSource ? this.RECT_WIDTH / 2 : -(this.RECT_WIDTH / 2);
    const cOffset = isSource ? this.CIRCLE_RADIUS : -this.CIRCLE_RADIUS;
    return {
      x:
        s.type === 'start' || s.type === 'end' ? s.x! + cOffset : s.x! + offset,
      y: s.y!,
    };
  }

  getOrthogonalPath(trans: Transition): string {
    const start = this.getConnector(trans.SOURCE_STATE_ID, true);
    const end = this.getConnector(trans.TARGET_STATE_ID, false);
    if (Math.abs(start.y - end.y) < 1)
      return `${start.x},${start.y} ${end.x},${end.y}`;

    const isFork =
      this.transitions.filter(
        (t) => t.SOURCE_STATE_ID === trans.SOURCE_STATE_ID
      ).length > 1;
    const isJoin =
      this.transitions.filter(
        (t) => t.TARGET_STATE_ID === trans.TARGET_STATE_ID
      ).length > 1;

    // Move bus bar closer to the hub to keep join edges tight
    const busOffset = this.H_GAP / 4;
    const midX = isFork
      ? start.x + busOffset
      : isJoin
      ? end.x - busOffset
      : (start.x + end.x) / 2;
    return `${start.x},${start.y} ${midX},${start.y} ${midX},${end.y} ${end.x},${end.y}`;
  }

  getLabelPos(trans: Transition) {
    const start = this.getConnector(trans.SOURCE_STATE_ID, true);
    const end = this.getConnector(trans.TARGET_STATE_ID, false);

    // Check if this transition is part of a fork
    const isFork =
      this.transitions.filter(
        (t) => t.SOURCE_STATE_ID === trans.SOURCE_STATE_ID
      ).length > 1;

    let x: number;
    let y: number;

    if (isFork) {
      // Position: At the END of the edge (near the target state)
      // We place it 30px to the left of the target connector
      x = end.x - 30;
      y = end.y - 12; // 12px above the line
    } else {
      // Position: Middle of the edge for linear/join transitions
      x = (start.x + end.x) / 2;
      // Use the target Y to stay on the horizontal segment of join/extension paths
      y = end.y - 12;
    }

    return { x, y };
  }
}
