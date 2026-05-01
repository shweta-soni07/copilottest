import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { LeaveRequest } from '../../../shared/interfaces/leave-request.interface';
import { LeaveType } from '../../../shared/interfaces/leave-type.interface';
import { LeaveRequestService } from '../leave-request';

@Component({
  selector: 'app-my-leaves',
  imports: [
    CommonModule,
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatCardModule,
    MatSelectModule,
    MatFormFieldModule,
  ],
  templateUrl: './my-leaves.html',
  styleUrl: './my-leaves.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyLeaves {
  private readonly service = inject(LeaveRequestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly leaveTypes: LeaveType[] = this.service.getLeaveTypes();
  readonly currentYear = new Date().getFullYear();
  readonly years = Array.from({ length: 5 }, (_, i) => this.currentYear - i);

  private readonly queryParams = toSignal(this.route.queryParams, { initialValue: {} as Params });

  readonly yearFilter = computed(() => {
    const y = this.queryParams()['year'];
    return y ? +y : this.currentYear;
  });
  readonly statusFilter = computed(() => this.queryParams()['status'] ?? '');
  readonly leaveTypeFilter = computed(() => this.queryParams()['leaveTypeId'] ?? '');

  readonly leaves = computed(() =>
    this.service.getMyLeaves({
      year: this.yearFilter(),
      status: this.statusFilter() || undefined,
      leaveTypeId: this.leaveTypeFilter() || undefined,
    }),
  );

  readonly displayedColumns = [
    'leaveType',
    'fromDate',
    'toDate',
    'workingDays',
    'status',
    'reason',
    'actions',
  ];

  setFilter(key: string, value: string | number | null): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [key]: value || null },
      queryParamsHandling: 'merge',
    });
  }

  cancel(id: string): void {
    this.service.cancel(id);
  }

  getLeaveTypeName(leaveTypeId: string): string {
    return this.service.getLeaveTypeName(leaveTypeId);
  }

  canCancel(leave: LeaveRequest): boolean {
    return leave.status === 'pending' || leave.status === 'approved';
  }
}
