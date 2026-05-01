import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { Department } from '../../../shared/interfaces/department.interface';
import { Employee } from '../../../shared/interfaces/employee.interface';
import { LeaveRequestService } from '../leave-request';
import { ConfirmDialogComponent, ConfirmDialogResult } from './confirm-dialog';

@Component({
  selector: 'app-approval-queue',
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
  templateUrl: './approval-queue.html',
  styleUrl: './approval-queue.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalQueue {
  readonly auth = inject(Auth);
  private readonly service = inject(LeaveRequestService);
  private readonly dialog = inject(MatDialog);

  readonly employees: Employee[] = this.service.getActiveEmployees();
  readonly departments: Department[] = this.service.getDepartments();

  readonly employeeFilter = signal('');
  readonly departmentFilter = signal('');

  readonly queue = computed(() =>
    this.service.getApprovalQueue({
      employeeId: this.employeeFilter() || undefined,
      departmentId: this.departmentFilter() || undefined,
    }),
  );

  readonly displayedColumns = [
    'employee',
    'leaveType',
    'fromDate',
    'toDate',
    'workingDays',
    'reason',
    'actions',
  ];

  getEmployeeName(id: string): string {
    return this.service.getEmployeeName(id);
  }

  getLeaveTypeName(id: string): string {
    return this.service.getLeaveTypeName(id);
  }

  approve(id: string): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Approve Leave Request',
        message: 'Are you sure you want to approve this leave request?',
        confirmLabel: 'Approve',
        confirmColor: 'primary',
      },
    });
    ref.afterClosed().subscribe((result: ConfirmDialogResult) => {
      if (result?.confirmed) {
        this.service.approve(id, result.comments);
      }
    });
  }

  reject(id: string): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '440px',
      data: {
        title: 'Reject Leave Request',
        message: 'Are you sure you want to reject this leave request?',
        showComments: true,
        confirmLabel: 'Reject',
        confirmColor: 'warn',
      },
    });
    ref.afterClosed().subscribe((result: ConfirmDialogResult) => {
      if (result?.confirmed) {
        this.service.reject(id, result.comments);
      }
    });
  }
}
