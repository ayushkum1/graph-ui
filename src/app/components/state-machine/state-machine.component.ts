import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { State, Transition } from '../../models/graph.model';
import { WorkflowDataService } from 'src/app/services/workflow-data.service';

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

  constructor(private workflowService: WorkflowDataService) {}

  ngOnInit(): void {
    const data = this.workflowService.getWorkflow();
    this.transitions = data.transitions;
    this.calculateLayout(data.rawStates);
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
