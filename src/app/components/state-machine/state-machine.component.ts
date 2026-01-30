import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  AfterViewInit,
} from '@angular/core';
import { State, Transition } from '../../models/graph.model';
import { WorkflowDataService } from 'src/app/services/workflow-data.service';

@Component({
  selector: 'app-state-machine',
  templateUrl: './state-machine.component.html',
  styleUrls: ['./state-machine.component.css'],
})
export class StateMachineComponent implements OnInit, AfterViewInit {
  @ViewChild('container') container!: ElementRef;

  absMinY = 0;
  positionedStates: State[] = [];
  transitions: Transition[] = [];
  zoomLevel: number = 1.0;
  hoveredTransitionId: number | null = null;
  // Layout Constants
  readonly RECT_WIDTH = 150;
  readonly RECT_HEIGHT = 60;
  readonly CIRCLE_RADIUS = 25;
  readonly H_GAP = 150;
  readonly V_GAP = 120; // Distance between lanes
  readonly MARGIN_LEFT = 100;
  readonly CENTER_Y = 0; // We will adjust this via absMinY

  constructor(private workflowService: WorkflowDataService) {}

  ngOnInit(): void {
    const data = this.workflowService.getWorkflow();
    this.transitions = data.transitions;
    this.calculateLayout(data.rawStates);
  }

  ngAfterViewInit() {
    setTimeout(() => this.zoomToFit(), 300);
  }

  /**
   * STEP 1: Generic Footprint Calculation
   * Determines how many vertical lanes a node and its entire subtree require.
   */
  getFootprint(
    stateId: number,
    states: State[],
    visited = new Set<number>()
  ): number {
    if (visited.has(stateId)) return 1;
    visited.add(stateId);

    const childTrans = this.transitions.filter(
      (t) => t.SOURCE_STATE_ID === stateId
    );
    const normal = childTrans.filter(
      (t) => states.find((s) => s.id === t.TARGET_STATE_ID)?.type !== 'failed'
    );
    const failed = childTrans.filter(
      (t) => states.find((s) => s.id === t.TARGET_STATE_ID)?.type === 'failed'
    );

    // Height required for self + vertical failed states
    const selfRequired = 1 + failed.length;

    if (normal.length === 0) return selfRequired;

    // Sum footprints of all normal outgoing branches (Forks)
    const branchesFootprint = normal
      .map((t) => this.getFootprint(t.TARGET_STATE_ID, states, visited))
      .reduce((a, b) => a + b, 0);

    return Math.max(selfRequired, branchesFootprint);
  }

  /**
   * STEP 2: Recursive Placement
   */
  calculateLayout(states: State[]): void {
    const stateInfo = new Map<number, { col: number; lane: number }>();
    const footprints = new Map<number, number>();

    // Pre-calculate all footprints
    states.forEach((s) =>
      footprints.set(s.id, this.getFootprint(s.id, states))
    );

    const placeNode = (stateId: number, col: number, startLane: number) => {
      if (stateInfo.has(stateId)) return;
      stateInfo.set(stateId, { col, lane: startLane });

      const childTrans = this.transitions.filter(
        (t) => t.SOURCE_STATE_ID === stateId
      );
      const normal = childTrans.filter(
        (t) => states.find((s) => s.id === t.TARGET_STATE_ID)?.type !== 'failed'
      );
      const failed = childTrans.filter(
        (t) => states.find((s) => s.id === t.TARGET_STATE_ID)?.type === 'failed'
      );

      // 1. Place Failed States (Directly below parent)
      failed.forEach((t, i) => {
        stateInfo.set(t.TARGET_STATE_ID, { col, lane: startLane + (i + 1) });
      });

      // 2. Place Fork Branches (Separated by their reserved footprints)
      let currentLane = startLane;
      normal.forEach((t) => {
        const childSize = footprints.get(t.TARGET_STATE_ID) || 1;
        placeNode(t.TARGET_STATE_ID, col + 1, currentLane);
        currentLane += childSize;
      });
    };

    const startNode = states.find((s) => s.type === 'start') || states[0];
    placeNode(startNode.id, 0, 0);

    // Coordinate Mapping
    this.positionedStates = states.map((s) => {
      const pos = stateInfo.get(s.id) || { col: 0, lane: 0 };
      return {
        ...s,
        x:
          this.MARGIN_LEFT +
          pos.col * (this.RECT_WIDTH + this.H_GAP) +
          this.RECT_WIDTH / 2,
        y: this.CENTER_Y + pos.lane * this.V_GAP,
        rowIndex: pos.lane, // used for edge bowing
      };
    });

    // STEP 3: Ensure the graph is visible (AbsMinY)
    const minY = Math.min(...this.positionedStates.map((s) => s.y!));
    this.absMinY = Math.abs(minY) + 100;
  }

  getConnector(id: number, isSource: boolean, trans?: Transition) {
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
    const s = this.positionedStates.find(
      (st) => st.id === trans.SOURCE_STATE_ID
    );
    const t = this.positionedStates.find(
      (st) => st.id === trans.TARGET_STATE_ID
    );
    if (!s || !t) return '';

    // Same Column (Vertical Failed State Loops)
    if (Math.abs(s.x! - t.x!) < 5) {
      const laneDiff = Math.abs((t.rowIndex || 0) - (s.rowIndex || 0));
      const bow = 70 + laneDiff * 25; // Incremental bow ensures no overlap
      const isFailed = t.type === 'failed';
      const side = isFailed ? -bow : bow;

      const startX =
        s.x! + (side > 0 ? this.RECT_WIDTH / 2 : -this.RECT_WIDTH / 2);
      const xMid = s.x! + side;
      return `${startX},${s.y} ${xMid},${s.y} ${xMid},${t.y} ${startX},${t.y}`;
    }

    // Normal Orthogonal Path
    const start = this.getConnector(trans.SOURCE_STATE_ID, true, trans);
    const end = this.getConnector(trans.TARGET_STATE_ID, false, trans);
    const midX = (start.x + end.x) / 2;
    return `${start.x},${start.y} ${midX},${start.y} ${midX},${end.y} ${end.x},${end.y}`;
  }

  zoomToFit() {
    if (!this.container || this.positionedStates.length === 0) return;
    const maxX = Math.max(...this.positionedStates.map((s) => s.x!)) + 200;
    const maxY =
      Math.max(...this.positionedStates.map((s) => s.y!)) + this.absMinY + 200;

    const scaleX = this.container.nativeElement.offsetWidth / maxX;
    const scaleY = this.container.nativeElement.offsetHeight / maxY;
    this.zoomLevel = Math.min(scaleX, scaleY, 1.0);
  }

  getLabelPos(trans: Transition) {
    const s = this.positionedStates.find(
      (st) => st.id === trans.SOURCE_STATE_ID
    );
    const t = this.positionedStates.find(
      (st) => st.id === trans.TARGET_STATE_ID
    );
    if (!s || !t) return { x: 0, y: 0 };

    // Vertical Loop Case
    if (Math.abs(s.x! - t.x!) < 5) {
      const laneDiff = Math.abs((t.rowIndex || 0) - (s.rowIndex || 0));
      const bow = 70 + laneDiff * 25;
      const isFailed = t.type === 'failed';
      const side = isFailed ? -bow : bow;

      // Place label on the outer edge of the bow
      return {
        x: s.x! + side + (isFailed ? -10 : 10),
        y: (s.y! + t.y!) / 2,
        anchor: isFailed ? 'end' : 'start',
      };
    }

    // Horizontal Orthogonal Case
    const startX = s.x! + this.RECT_WIDTH / 2;
    const endX = t.x! - this.RECT_WIDTH / 2;
    const midX = (startX + endX) / 2;

    return {
      x: midX,
      y: (s.y! + t.y!) / 2 - 10,
      anchor: 'middle',
    };
  }
}
