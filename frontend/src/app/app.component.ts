import { Component, OnInit, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Toast Notifications -->
    <div class="toast-wrap">
      <div *ngFor="let t of toasts" class="toast-box" [ngClass]="'toast-' + t.type">
        {{ t.msg }}
      </div>
    </div>

    <div class="app-shell">
      <div class="container-fluid py-4 px-4">
        <header class="text-center mb-5">
          <h1 class="main-title">Smart Time Table Generator</h1>
          <p class="sub-text">AI-Powered Clash-Free Schedule Optimization</p>
        </header>

        <div class="row g-4">
          <!-- LEFT: Input Forms -->
          <div class="col-xl-4 col-lg-5">

            <!-- TEACHERS -->
            <div class="card-glass mb-4">
              <h6 class="label-heading">👨‍🏫 Teachers</h6>
              <div class="field-row">
                <label>Full Name</label>
                <input type="text" class="ff" placeholder="e.g. Dr. Ramesh Kumar" [(ngModel)]="teacherName" />
              </div>
              <div class="field-row">
                <label>Department</label>
                <input type="text" class="ff" placeholder="e.g. Computer Science" [(ngModel)]="teacherDept" />
              </div>
              <button type="button" class="btn-action" (mousedown)="addTeacher()">+ Add Teacher</button>
              <div class="chips mt-3">
                <span *ngFor="let t of teachers" class="chip">
                  {{t.name}} <small>({{t.dept || 'N/A'}})</small>
                  <button type="button" class="chip-x" (mousedown)="delTeacher(t.id)">&times;</button>
                </span>
                <em *ngIf="teachers.length===0" class="no-data">No teachers yet.</em>
              </div>
            </div>

            <!-- SUBJECTS -->
            <div class="card-glass mb-4">
              <h6 class="label-heading">📚 Subjects</h6>
              <div class="field-row">
                <label>Subject Name</label>
                <input type="text" class="ff" placeholder="e.g. Database Systems" [(ngModel)]="subjectName" />
              </div>
              <div class="field-row">
                <label>Hours Per Week</label>
                <input type="number" class="ff" placeholder="e.g. 4" min="2" max="8" [(ngModel)]="subjectHours" />
              </div>
              <button type="button" class="btn-action" (mousedown)="addSubject()">+ Add Subject</button>
              <div class="chips mt-3">
                <span *ngFor="let s of subjects" class="chip">
                  {{s.name}} <small>({{s.hoursPerWeek}}h/wk)</small>
                  <button type="button" class="chip-x" (mousedown)="delSubject(s.id)">&times;</button>
                </span>
                <em *ngIf="subjects.length===0" class="no-data">No subjects yet.</em>
              </div>
            </div>

            <!-- ROOMS -->
            <div class="card-glass mb-4">
              <h6 class="label-heading">🚪 Rooms / Labs</h6>
              <div class="field-row">
                <label>Room Name</label>
                <input type="text" class="ff" placeholder="e.g. CSE Lab - Block A" [(ngModel)]="roomName" />
              </div>
              <button type="button" class="btn-action" (mousedown)="addRoom()">+ Add Room</button>
              <div class="chips mt-3">
                <span *ngFor="let r of rooms" class="chip">
                  {{r.name}}
                  <button type="button" class="chip-x" (mousedown)="delRoom(r.id)">&times;</button>
                </span>
                <em *ngIf="rooms.length===0" class="no-data">No rooms yet.</em>
              </div>
            </div>

          </div>

          <!-- RIGHT: Timetable -->
          <div class="col-xl-8 col-lg-7">
            <div class="card-glass h-100">
              <div class="toolbar mb-4">
                <div>
                  <h5 class="tt-heading">Generated Time Table</h5>
                  <small class="sub-text">Genetic Algorithm Engine</small>
                </div>
                <div class="d-flex gap-2 flex-wrap">
                  <button type="button" class="btn-clear" (mousedown)="clearAll()">🗑 Clear All</button>
                  <button type="button" class="btn-download" [disabled]="timetable.length === 0" (mousedown)="downloadImage()">📥 Download</button>
                  <button type="button" class="btn-gen" [disabled]="generating" (mousedown)="generate()">
                    <span *ngIf="generating" class="spinner"></span>
                    {{ generating ? 'Generating...' : '⚡ Generate Schedule' }}
                  </button>
                </div>
              </div>

              <!-- Slots Status / Warnings -->
              <div *ngIf="getTotalRequestedHours() > getTotalAvailableHours() && rooms.length > 0" class="alert-box error">
                <strong>Attention:</strong> Required hours ({{getTotalRequestedHours()}}) exceed Room capacity ({{getTotalAvailableHours()}}).
              </div>
              <div *ngIf="getTotalRequestedHours() === getTotalAvailableHours() && rooms.length > 0" class="alert-box info">
                Slots has been filled.
              </div>
              <div *ngIf="teachers.length > 0 && subjects.length > teachers.length * 2" class="alert-box warn">
                <strong>Warning:</strong> Too many subjects. A faculty should ideally handle 1 or 2 subjects. The generator will try its best to limit it.
              </div>

              <!-- Grid Table -->
              <div *ngIf="timetable.length > 0" class="table-scroll">
                <table id="tt-grid" class="schedule-table grid-view">
                  <thead>
                    <tr>
                      <th class="time-col"></th>
                      <th *ngFor="let d of days">{{ d }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let slot of timeSlots">
                      <td class="col-time"><span class="time-badge">{{ slot }}</span></td>
                      <td *ngFor="let d of days" class="cell-day">
                        <ng-container *ngIf="grid[slot][d].length > 0; else specialPeriod">
                          <div *ngFor="let entry of grid[slot][d]" class="entry-card">
                            <div class="e-sub">{{ entry.subjectName }}</div>
                            <div class="e-teach">{{ entry.teacherName }}</div>
                            <div class="e-room">{{ entry.roomName }}</div>
                          </div>
                        </ng-container>
                        <ng-template #specialPeriod>
                          <ng-container *ngIf="gridMeta[slot][d] === 'FREE'; else mentorCard">
                            <div class="free-period-card">🕐 FREE PERIOD</div>
                          </ng-container>
                          <ng-template #mentorCard>
                            <ng-container *ngIf="gridMeta[slot][d] === 'MENTOR'; else blankCard">
                              <div class="mentor-card">🎓 MENTOR HOUR</div>
                            </ng-container>
                            <ng-template #blankCard>
                              <div class="free-period-card">🕐 FREE PERIOD</div>
                            </ng-template>
                          </ng-template>
                        </ng-template>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Empty State -->
              <div *ngIf="timetable.length === 0 && !generating" class="empty-state">
                <div class="empty-icon">🗓️</div>
                <p>No schedule generated yet.</p>
                <small>Add Teachers, Subjects & Rooms then click Generate Schedule.</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    :host { display:block; min-height:100vh; background:#080d1a; color:#dde1ec; font-family:'Inter',sans-serif; }

    .toast-wrap { position:fixed; top:18px; right:18px; z-index:9999; display:flex; flex-direction:column; gap:8px; pointer-events:none; }
    .toast-box { padding:12px 18px; border-radius:10px; font-size:.875rem; font-weight:500; min-width:240px; max-width:340px; animation:slideIn .3s ease,fadeOut .35s ease 3.6s forwards; }
    .toast-success { background:rgba(16,185,129,.12); border:1px solid rgba(16,185,129,.35); color:#6ee7b7; }
    .toast-error   { background:rgba(239,68,68,.12);  border:1px solid rgba(239,68,68,.35);  color:#fca5a5; }
    .toast-info    { background:rgba(251,191,36,.10); border:1px solid rgba(251,191,36,.3);  color:#fcd34d; }
    @keyframes slideIn { from{opacity:0;transform:translateX(40px)} to{opacity:1;transform:translateX(0)} }
    @keyframes fadeOut  { from{opacity:1} to{opacity:0;transform:translateY(-8px)} }

    .app-shell { min-height:100vh; background:radial-gradient(ellipse at 15% 10%,rgba(99,102,241,.12),transparent 55%),radial-gradient(ellipse at 85% 85%,rgba(168,85,247,.10),transparent 55%); }

    .main-title { font-size:clamp(1.8rem,4vw,2.8rem); font-weight:800; background:linear-gradient(90deg,#818cf8,#c084fc,#e879f9); -webkit-background-clip:text; -webkit-text-fill-color:transparent; margin:0; }
    .sub-text { color:#64748b; font-size:.9rem; }

    .card-glass { background:rgba(15,23,42,.75); border:1px solid rgba(255,255,255,.07); border-radius:18px; padding:22px 24px; }
    .label-heading { font-size:.9rem; font-weight:700; color:#c7d2fe; margin-bottom:14px; }

    .field-row { margin-bottom:12px; }
    .field-row label { display:block; font-size:.73rem; font-weight:600; color:#94a3b8; text-transform:uppercase; letter-spacing:.4px; margin-bottom:5px; }
    .ff { width:100%; background:rgba(2,6,23,.85); border:1px solid rgba(255,255,255,.09); border-radius:9px; padding:10px 14px; color:#f1f5f9; font-size:.9rem; font-family:'Inter',sans-serif; }
    .ff::placeholder { color:#334155; }
    .ff:focus { outline:none; border-color:#6366f1; box-shadow:0 0 0 3px rgba(99,102,241,.15); }

    /* BUTTONS — NO transforms that could interfere with clicks */
    .btn-action {
      width:100%; padding:10px; border:none; border-radius:9px;
      background:linear-gradient(135deg,#4f46e5,#7c3aed);
      color:#fff; font-weight:600; font-family:'Inter',sans-serif; font-size:.875rem;
      cursor:pointer; user-select:none; -webkit-tap-highlight-color:transparent;
    }
    .btn-action:active { opacity:.85; }

    .btn-gen {
      padding:10px 22px; border:none; border-radius:9px;
      background:linear-gradient(135deg,#6366f1,#a855f7);
      color:#fff; font-weight:700; font-family:'Inter',sans-serif; font-size:.875rem;
      cursor:pointer; white-space:nowrap; display:flex; align-items:center; gap:8px;
      user-select:none; -webkit-tap-highlight-color:transparent;
    }
    .btn-gen:disabled { opacity:.65; cursor:not-allowed; }

    .btn-clear {
      padding:10px 16px; border:1px solid rgba(239,68,68,.3); border-radius:9px;
      background:rgba(239,68,68,.08); color:#fca5a5;
      font-weight:600; font-family:'Inter',sans-serif; font-size:.875rem;
      cursor:pointer; user-select:none; -webkit-tap-highlight-color:transparent;
    }

    .chips { display:flex; flex-wrap:wrap; gap:6px; }
    .chip { display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.07); border-radius:7px; padding:5px 10px; font-size:.8rem; }
    .chip small { color:#64748b; }
    .chip-x { background:none; border:none; color:#ef4444; cursor:pointer; font-size:1rem; padding:0 4px; line-height:1; user-select:none; }
    .no-data { font-size:.78rem; color:#475569; }

    .toolbar { display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; }
    .tt-heading { font-size:1.1rem; font-weight:700; color:#f1f5f9; margin:0; }

    .spinner { width:14px; height:14px; border:2px solid rgba(255,255,255,.3); border-top-color:#fff; border-radius:50%; animation:spin .7s linear infinite; flex-shrink:0; display:inline-block; }
    @keyframes spin { to{transform:rotate(360deg)} }

    .table-scroll { overflow-x:auto; }
    .schedule-table { width:100%; border-collapse:separate; border-spacing:0 5px; }
    .schedule-table th { padding:10px 14px; color:#64748b; text-transform:uppercase; font-size:.68rem; font-weight:700; letter-spacing:.6px; text-align:left; white-space:nowrap; }
    .schedule-table tbody tr { background:rgba(255,255,255,.025); }
    .schedule-table tbody tr:hover { background:rgba(99,102,241,.08); }
    .schedule-table td { padding:13px 14px; font-size:.875rem; border-top:1px solid rgba(255,255,255,.04); border-bottom:1px solid rgba(255,255,255,.04); }
    .schedule-table td:first-child { border-left:1px solid rgba(255,255,255,.04); border-radius:9px 0 0 9px; }
    .schedule-table td:last-child  { border-right:1px solid rgba(255,255,255,.04); border-radius:0 9px 9px 0; }

    .col-day { font-weight:700; color:#a5b4fc; }
    .col-subject { font-weight:600; color:#f1f5f9; }
    .col-teacher { color:#c084fc; }
    .col-muted { color:#64748b; font-size:.82rem; }
    .time-badge { background:rgba(99,102,241,.12); color:#818cf8; padding:3px 9px; border-radius:5px; font-weight:600; font-size:.75rem; }

    .empty-state { display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:280px; text-align:center; color:#475569; }
    .empty-icon { font-size:3rem; opacity:.35; margin-bottom:12px; }
    .empty-state p { color:#64748b; font-weight:600; margin-bottom:4px; }
    .empty-state small { font-size:.82rem; max-width:300px; }

    /* Grid Styles */
    .grid-view { border-collapse:collapse; border-spacing:0; }
    .grid-view th { background:#7c1236; color:#fff; text-align:center; padding:12px; font-size:.85rem; border:2px solid #080d1a; }
    .grid-view .time-col { background:#7c1236; width:130px; }
    .grid-view .col-time { background:#7c1236; border:2px solid #080d1a; text-align:center; padding:8px; }
    .grid-view .col-time .time-badge { background:none; color:#f1f5f9; padding:0; font-size:.8rem; }
    .grid-view .cell-day { vertical-align:top; border:2px solid #080d1a; background:#f0f0f0; padding:4px; min-width:140px; }
    .entry-card { background:#fff; border-radius:4px; padding:6px; margin-bottom:4px; box-shadow:0 1px 2px rgba(0,0,0,.1); border-left:3px solid #6366f1; }
    .e-sub { font-weight:700; color:#1e293b; font-size:.8rem; }
    .e-teach { font-size:.7rem; color:#64748b; margin-top:2px; }
    .e-room { font-size:.7rem; color:#8b5cf6; font-weight:600; display:block; margin-top:2px; }
    .schedule-table.grid-view tbody tr:hover { background:none; }
    
    .free-period-card { background:rgba(100,116,139,.15); border:1px dashed #64748b; border-radius:4px; padding:10px 6px; text-align:center; font-size:.7rem; font-weight:700; color:#64748b; letter-spacing:.4px; }
    .mentor-card { background:rgba(139,92,246,.15); border:1px dashed #8b5cf6; border-radius:4px; padding:10px 6px; text-align:center; font-size:.7rem; font-weight:700; color:#a78bfa; letter-spacing:.4px; }

    .btn-download {
      padding:10px 16px; border:1px solid rgba(16,185,129,.3); border-radius:9px;
      background:rgba(16,185,129,.08); color:#6ee7b7;
      font-weight:600; font-family:'Inter',sans-serif; font-size:.875rem;
      cursor:pointer; user-select:none; -webkit-tap-highlight-color:transparent;
    }
    .btn-download:disabled { opacity:.45; cursor:not-allowed; }

    .alert-box { padding:10px 14px; border-radius:8px; margin-bottom:14px; font-size:.85rem; font-weight:500; }
    .alert-box.info { background:rgba(59,130,246,.15); color:#93c5fd; border:1px solid rgba(59,130,246,.3); }
    .alert-box.error { background:rgba(239,68,68,.15); color:#fca5a5; border:1px solid rgba(239,68,68,.3); }
    .alert-box.warn { background:rgba(245,158,11,.15); color:#fcd34d; border:1px solid rgba(245,158,11,.3); }
  `]
})
export class AppComponent implements OnInit {
  teachers: any[] = [];
  subjects: any[] = [];
  rooms: any[] = [];
  timetable: any[] = [];

  days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  timeSlots = [
    '09:00 AM - 09:50 AM',
    '09:50 AM - 10:40 AM',
    '10:50 AM - 11:40 AM',
    '11:40 AM - 12:30 PM',
    '01:30 PM - 02:20 PM',
    '02:20 PM - 03:10 PM',
    '03:10 PM - 04:00 PM'
  ];
  grid: Record<string, Record<string, any[]>> = {};
  gridMeta: Record<string, Record<string, string>> = {}; // 'FREE' | 'MENTOR' | ''

  teacherName = '';
  teacherDept = '';
  subjectName = '';
  subjectHours = 4;
  roomName = '';

  generating = false;
  toasts: { id: number; msg: string; type: string }[] = [];
  private tid = 0;

  constructor(private api: ApiService, private zone: NgZone) {}

  ngOnInit() {
    this.loadTeachers();
    this.loadSubjects();
    this.loadRooms();
    this.loadTimetable();
  }

  show(msg: string, type = 'success') {
    const id = ++this.tid;
    this.toasts = [...this.toasts, { id, msg, type }];
    setTimeout(() => { this.zone.run(() => { this.toasts = this.toasts.filter(t => t.id !== id); }); }, 4200);
  }

  loadTeachers()  { this.api.getTeachers().subscribe({ next: d => this.teachers = d, error: () => {} }); }
  loadSubjects()  { this.api.getSubjects().subscribe({ next: d => this.subjects = d, error: () => {} }); }
  loadRooms()     { this.api.getRooms().subscribe({ next: d => this.rooms = d, error: () => {} }); }
  loadTimetable() { this.api.getTimetable().subscribe({ next: d => { this.timetable = d; this.buildGrid(); }, error: () => {} }); }

  getTotalRequestedHours(): number {
    return this.subjects.reduce((sum, s) => sum + (Number(s.hoursPerWeek) || 0), 0);
  }

  getTotalAvailableHours(): number {
    return this.rooms.length * 35; // 5 days * 7 periods
  }

  buildGrid() {
    this.grid = {};
    this.gridMeta = {};
    for (const slot of this.timeSlots) {
      this.grid[slot] = {};
      this.gridMeta[slot] = {};
      for (const day of this.days) {
        this.grid[slot][day] = [];
        this.gridMeta[slot][day] = '';
      }
    }
    for (const row of this.timetable) {
      if (this.grid[row.timeSlot]?.[row.day] !== undefined) {
        this.grid[row.timeSlot][row.day].push(row);
      }
    }
    // Per-day: assign 1 FREE PERIOD and 2 MENTOR HOURs to first 3 empty slots found
    for (const day of this.days) {
      let freeCount = 0, mentorCount = 0;
      for (const slot of this.timeSlots) {
        if (this.grid[slot][day].length === 0 && this.gridMeta[slot][day] === '') {
          if (freeCount < 1) { this.gridMeta[slot][day] = 'FREE'; freeCount++; }
          else if (mentorCount < 2) { this.gridMeta[slot][day] = 'MENTOR'; mentorCount++; }
          else { this.gridMeta[slot][day] = 'FREE'; } // fallback
        }
      }
    }
  }

  addTeacher() {
    const name = this.teacherName.trim();
    if (!name) { this.show('Enter a teacher name.', 'error'); return; }
    const payload = { name, dept: this.teacherDept.trim() || null };
    this.teacherName = ''; this.teacherDept = '';
    this.show('Adding teacher...', 'info');
    this.api.addTeacher(payload).subscribe({
      next: () => { this.show('"' + name + '" added!'); this.loadTeachers(); },
      error: (e: any) => this.show(e.error?.error || 'Failed', 'error')
    });
  }

  delTeacher(id: number) {
    this.api.deleteTeacher(id).subscribe({
      next: () => { this.show('Teacher removed.', 'info'); this.loadTeachers(); },
      error: () => this.show('Delete failed.', 'error')
    });
  }

  addSubject() {
    const name = this.subjectName.trim();
    if (!name) { this.show('Enter a subject name.', 'error'); return; }
    const hrs = Number(this.subjectHours) || 4;
    if (hrs < 2 || hrs > 8) { this.show('Each subject must have between 2 and 8 hours.', 'error'); return; }
    
    const payload = { name, code: null, hoursPerWeek: hrs };
    this.subjectName = ''; this.subjectHours = 4;
    this.show('Adding subject...', 'info');
    this.api.addSubject(payload).subscribe({
      next: () => { this.show('"' + name + '" added!'); this.loadSubjects(); },
      error: (e: any) => this.show(e.error?.error || 'Failed', 'error')
    });
  }

  delSubject(id: number) {
    this.api.deleteSubject(id).subscribe({
      next: () => { this.show('Subject removed.', 'info'); this.loadSubjects(); },
      error: () => this.show('Delete failed.', 'error')
    });
  }

  addRoom() {
    const name = this.roomName.trim();
    if (!name) { this.show('Enter a room name.', 'error'); return; }
    const payload = { name, capacity: 60 };
    this.roomName = '';
    this.show('Adding room...', 'info');
    this.api.addRoom(payload).subscribe({
      next: () => { this.show('"' + name + '" added!'); this.loadRooms(); },
      error: (e: any) => this.show(e.error?.error || 'Failed', 'error')
    });
  }

  delRoom(id: number) {
    this.api.deleteRoom(id).subscribe({
      next: () => { this.show('Room removed.', 'info'); this.loadRooms(); },
      error: () => this.show('Delete failed.', 'error')
    });
  }

  generate() {
    if (this.generating) return;
    this.generating = true;
    this.show('Generating schedule...', 'info');
    this.api.generateTimetable().subscribe({
      next: (res: any) => {
        this.zone.run(() => {
          this.show('Schedule ready! (' + (res.generationTime || '') + ')');
          this.api.getTimetable().subscribe({
            next: (rows: any[]) => this.zone.run(() => { this.timetable = rows; this.buildGrid(); this.generating = false; }),
            error: () => this.zone.run(() => { this.generating = false; })
          });
        });
      },
      error: (err: any) => {
        this.zone.run(() => {
          this.generating = false;
          this.show(err.error?.error || err.message || 'Generation failed.', 'error');
        });
      }
    });
  }

  clearAll() {
    this.api.clearAllData().subscribe({
      next: () => {
        this.teachers = []; this.subjects = []; this.rooms = []; this.timetable = [];
        this.buildGrid();
        this.show('All data cleared.', 'info');
      },
      error: () => this.show('Failed to clear data.', 'error')
    });
  }

  downloadImage() {
    const el = document.getElementById('tt-grid');
    if (!el) { this.show('Grid not found.', 'error'); return; }
    this.show('Preparing download...', 'info');
    html2canvas(el, { backgroundColor: '#f0f0f0', scale: 2 }).then(canvas => {
      const link = document.createElement('a');
      link.download = 'timetable.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      this.show('Timetable downloaded!', 'success');
    }).catch(() => this.show('Download failed.', 'error'));
  }
}
