import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { LeaveApproval } from '../../../shared/interfaces/leave-approval.interface';
import { LeaveRequest } from '../../../shared/interfaces/leave-request.interface';
import { LeaveRequestService } from '../leave-request';

@Component({
  selector: 'app-leave-detail',
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
  ],
  templateUrl: './leave-detail.html',
  styleUrl: './leave-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveDetail implements OnInit {
  readonly auth = inject(Auth);
  private readonly service = inject(LeaveRequestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly request = signal<LeaveRequest | null>(null);
  readonly approvals = signal<LeaveApproval[]>([]);
  readonly notFound = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/leave-requests/my-leaves']);
      return;
    }
    if (!this.service.canAccessDetail(id)) {
      this.router.navigate(['/unauthorized']);
      return;
    }
    const req = this.service.getById(id);
    if (!req) {
      this.notFound.set(true);
      return;
    }
    this.request.set(req);
    this.approvals.set(this.service.getApprovals(id));
  }

  get leaveTypeName(): string {
    const req = this.request();
    return req ? this.service.getLeaveTypeName(req.leaveTypeId) : '';
  }

  get employeeName(): string {
    const req = this.request();
    return req ? this.service.getEmployeeName(req.employeeId) : '';
  }

  getApproverName(approverEmployeeId: string): string {
    return this.service.getEmployeeName(approverEmployeeId);
  }

  canCancel(): boolean {
    const req = this.request();
    if (!req) return false;
    const canByStatus = req.status === 'pending' || req.status === 'approved';
    const isOwner = req.employeeId === this.auth.user()?.employeeId;
    return canByStatus && (isOwner || this.auth.isHrAdmin());
  }

  cancel(): void {
    const req = this.request();
    if (!req) return;
    this.service.cancel(req.id);
    this.router.navigate(['/leave-requests/my-leaves']);
  }
}
