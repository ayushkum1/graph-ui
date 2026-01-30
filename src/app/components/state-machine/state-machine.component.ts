import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  AfterViewInit,
  Input,
  SimpleChanges,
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
  svgWidth: number = 0;
  svgHeight: number = 0;
  @Input() subWorkflowId: number | null = null;
  isModalOpen = false;
  selectedSubWorkflowId: number | null = null;
  // Layout Constants
  readonly RECT_WIDTH = 150;
  readonly RECT_HEIGHT = 60;
  readonly CIRCLE_RADIUS = 35;
  readonly H_GAP = 150;
  readonly V_GAP = 120;
  readonly MARGIN_LEFT = 80;

  constructor(private workflowService: WorkflowDataService) {}

  ngOnInit(): void {
    this.loadGraph();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['subWorkflowId'] && !changes['subWorkflowId'].firstChange) {
      this.loadGraph();
    }
  }

  loadGraph() {
    // Determine which ID to use: the input from parent, or default to 1
    console.log('this.selectedSubWorkflowId', this.selectedSubWorkflowId);
    const idToFetch = this.subWorkflowId || this.selectedSubWorkflowId || 9;

    console.log('Fetching Workflow ID:', idToFetch);

    const data = this.workflowService.getWorkflow(idToFetch);

    this.transitions = data.transitions;
    // Ensure we use data.rawStates or data.states based on your service structure
    this.calculateLayout(data.states || data.states);

    setTimeout(() => this.resetZoom(), 100);
  }

  ngAfterViewInit() {
    // Initial centering and fitting
    setTimeout(() => this.resetZoom(), 300);
  }

  // --- CANVAS DIMENSION LOGIC ---
  updateCanvasDimensions() {
    if (this.positionedStates.length === 0) return;

    // Find the maximum bounds of the graph
    const maxX =
      Math.max(...this.positionedStates.map((s) => s.x!)) + this.RECT_WIDTH;
    const maxY =
      Math.max(...this.positionedStates.map((s) => s.y!)) +
      this.absMinY +
      this.RECT_HEIGHT;

    // Set SVG pixel size based on content * zoom to trigger container overflow
    this.svgWidth = (maxX + 200) * this.zoomLevel;
    this.svgHeight = (maxY + 200) * this.zoomLevel;
  }

  // --- ZOOM CONTROLS ---
  zoomIn() {
    this.zoomLevel = Math.min(this.zoomLevel + 0.1, 2);
    this.updateCanvasDimensions();
  }

  zoomOut() {
    this.zoomLevel = Math.max(this.zoomLevel - 0.1, 0.2);
    this.updateCanvasDimensions();
  }

  resetZoom() {
    if (!this.container) return;
    const maxX =
      Math.max(...this.positionedStates.map((s) => s.x!)) + this.RECT_WIDTH;
    const maxY =
      Math.max(...this.positionedStates.map((s) => s.y!)) + this.absMinY + 100;

    const scaleX = (this.container.nativeElement.offsetWidth - 50) / maxX;
    const scaleY = (this.container.nativeElement.offsetHeight - 50) / maxY;

    this.zoomLevel = Math.min(scaleX, scaleY, 1.0);
    this.updateCanvasDimensions();
  }

  // --- LAYOUT ENGINE ---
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

    const selfRequired = 1 + failed.length;
    if (normal.length === 0) return selfRequired;

    const branchesFootprint = normal
      .map((t) => this.getFootprint(t.TARGET_STATE_ID, states, visited))
      .reduce((a, b) => a + b, 0);

    return Math.max(selfRequired, branchesFootprint);
  }

  calculateLayout(states: State[]): void {
    const stateInfo = new Map<number, { col: number; lane: number }>();
    const footprints = new Map<number, number>();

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

      failed.forEach((t, i) => {
        stateInfo.set(t.TARGET_STATE_ID, { col, lane: startLane + (i + 1) });
      });

      let currentLane = startLane;
      normal.forEach((t) => {
        const childSize = footprints.get(t.TARGET_STATE_ID) || 1;
        placeNode(t.TARGET_STATE_ID, col + 1, currentLane);
        currentLane += childSize;
      });
    };

    const startNode = states.find((s) => s.type === 'start') || states[0];
    placeNode(startNode.id, 0, 0);

    this.positionedStates = states.map((s) => {
      const pos = stateInfo.get(s.id) || { col: 0, lane: 0 };
      return {
        ...s,
        x:
          this.MARGIN_LEFT +
          pos.col * (this.RECT_WIDTH + this.H_GAP) +
          this.RECT_WIDTH / 2,
        y: pos.lane * this.V_GAP,
        rowIndex: pos.lane,
      };
    });

    const minY = Math.min(...this.positionedStates.map((s) => s.y!));
    this.absMinY = Math.abs(minY) + 100;
    this.updateCanvasDimensions();
  }

  // --- PATHING & MARKERS ---
  getOrthogonalPath(trans: Transition): string {
    const s = this.positionedStates.find(
      (st) => st.id === trans.SOURCE_STATE_ID
    );
    const t = this.positionedStates.find(
      (st) => st.id === trans.TARGET_STATE_ID
    );
    if (!s || !t) return '';

    if (Math.abs(s.x! - t.x!) < 5) {
      const laneDiff = Math.abs((t.rowIndex || 0) - (s.rowIndex || 0));
      const bow = 70 + laneDiff * 25;
      const side = t.type === 'failed' ? -bow : bow;
      const startX =
        s.x! + (side > 0 ? this.RECT_WIDTH / 2 : -this.RECT_WIDTH / 2);
      const xMid = s.x! + side;
      return `${startX},${s.y} ${xMid},${s.y} ${xMid},${t.y} ${startX},${t.y}`;
    }

    const startX =
      s.x! + (s.type === 'start' ? this.CIRCLE_RADIUS : this.RECT_WIDTH / 2);
    const endX =
      t.x! - (t.type === 'end' ? this.CIRCLE_RADIUS : this.RECT_WIDTH / 2);
    const midX = (startX + endX) / 2;
    return `${startX},${s.y} ${midX},${s.y} ${midX},${t.y} ${endX},${t.y}`;
  }

  getLabelPos(trans: Transition) {
    const s = this.positionedStates.find(
      (st) => st.id === trans.SOURCE_STATE_ID
    );
    const t = this.positionedStates.find(
      (st) => st.id === trans.TARGET_STATE_ID
    );
    if (!s || !t) return { x: 0, y: 0, anchor: 'middle' };

    if (Math.abs(s.x! - t.x!) < 5) {
      const laneDiff = Math.abs((t.rowIndex || 0) - (s.rowIndex || 0));
      const bow = 70 + laneDiff * 25;
      const isFailed = t.type === 'failed';
      return {
        x: s.x! + (isFailed ? -bow - 10 : bow + 10),
        y: (s.y! + t.y!) / 2,
        anchor: isFailed ? 'end' : 'start',
      };
    }
    return {
      x: (s.x! + t.x!) / 2 - 20,
      y: (s.y! + t.y!) / 2 - 10,
      anchor: 'middle',
    };
  }

  getStateLogicMarkers(stateId: number) {
    const outgoing = this.transitions.filter(
      (t) => t.SOURCE_STATE_ID === stateId
    );
    const markers = [];
    if (outgoing.some((t) => t.APPLY_GUARD))
      markers.push({ label: 'G', color: '#f59e0b', title: 'Has Guard Logic' });
    if (outgoing.some((t) => t.APPLY_ACTION))
      markers.push({ label: 'A', color: '#3b82f6', title: 'Has Action Logic' });
    if (outgoing.some((t) => t.APPLY_ACTIVITY))
      markers.push({
        label: '⚙',
        color: '#8b5cf6',
        title: 'Has Activity Logic',
      });
    return markers;
  }

  openSubWorkflow(id: number | undefined) {
    console.log('ID: ', id);
    if (id) {
      this.selectedSubWorkflowId = id;
      console.log(
        'this.selectedSubWorkflowId(openSubWorkflow): ',
        this.selectedSubWorkflowId
      );
      this.isModalOpen = true;
    }
  }

  closeModal() {
    console.log('inside close modal');
    this.isModalOpen = false;
    this.selectedSubWorkflowId = null;
  }

  isJunction(state: State): boolean {
    if (state.type === 'junction') return true;

    // Check if any outgoing transition from this state has APPLY_JUNCTION = 1
    return this.transitions.some(
      (t) => t.SOURCE_STATE_ID === state.id && t.APPLY_JUNCTION === 1
    );
  }
}
